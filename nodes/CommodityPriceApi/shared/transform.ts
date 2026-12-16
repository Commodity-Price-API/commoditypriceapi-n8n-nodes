import type {
	DeclarativeRestApiSettings,
	IDataObject,
	IExecutePaginationFunctions,
	IExecuteSingleFunctions,
	IN8nHttpFullResponse,
	INodeExecutionData,
} from 'n8n-workflow';

/*
 * Turns CommodityPriceAPI responses into one n8n item per price.
 * With "Simplify" turned off, the raw response is returned unchanged.
 */

type Rows = IDataObject[];

const asObject = (value: unknown): IDataObject =>
	value && typeof value === 'object' && !Array.isArray(value) ? (value as IDataObject) : {};

const bodyOf = (items: INodeExecutionData[], response: IN8nHttpFullResponse): IDataObject =>
	asObject(response?.body ?? items[0]?.json);

const toIso = (timestamp: unknown): string | null =>
	typeof timestamp === 'number' ? new Date(timestamp * 1000).toISOString() : null;

const orNull = (value: unknown) => (value === undefined ? null : value);

const metaOf = (body: IDataObject, symbol: string): IDataObject =>
	asObject(asObject(body.metadata)[symbol]);

const ohlc = (value: unknown): IDataObject => {
	const r = asObject(value);
	return { open: orNull(r.open), high: orNull(r.high), low: orNull(r.low), close: orNull(r.close) };
};

const toItems = (rows: Rows): INodeExecutionData[] => rows.map((json) => ({ json }));

/*
 * The API reports symbols it could not return as asked in `unresolved`, keyed by the
 * symbol that was sent. An entry either has `resolvedTo` (the rate was returned under
 * that symbol instead) or explains why there is no rate (`suggestions`, `expiredOn`).
 * Substituted rows get `requestedSymbol` and `message`; symbols with no rate get a row
 * of their own, built by `emptyRow`, so they do not silently disappear.
 */
const withUnresolved = (
	body: IDataObject,
	rows: Rows,
	emptyRow: (symbol: string) => IDataObject,
): Rows => {
	const missing: Rows = [];
	for (const [requested, value] of Object.entries(asObject(body.unresolved))) {
		const info = asObject(value);
		const message = orNull(info.message);
		if (typeof info.resolvedTo === 'string') {
			for (const row of rows) {
				if (row.symbol === info.resolvedTo)
					Object.assign(row, { requestedSymbol: requested, message });
			}
			continue;
		}
		const row: IDataObject = { ...emptyRow(requested), message };
		if (Array.isArray(info.suggestions)) row.suggestions = info.suggestions;
		if (info.expiredOn !== undefined) row.expiredOn = info.expiredOn;
		missing.push(row);
	}
	return [...rows, ...missing];
};

const withWarning = (body: IDataObject, rows: Rows): Rows => {
	if (typeof body.warning !== 'string' || body.warning === '') return rows;
	return rows.map((row) => ({ ...row, warning: body.warning }));
};

const NO_OHLC: IDataObject = { open: null, high: null, low: null, close: null };

function simplify(this: IExecuteSingleFunctions): boolean {
	return this.getNodeParameter('simplify', true) as boolean;
}

export async function splitLatestPrices(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (!simplify.call(this)) return items;
	const body = bodyOf(items, response);
	const updatedAt = toIso(body.timestamp);
	const rows: Rows = Object.entries(asObject(body.rates)).map(([symbol, price]) => {
		const meta = metaOf(body, symbol);
		return {
			symbol,
			price: orNull(price),
			currency: orNull(meta.quote),
			unit: orNull(meta.unit),
			updatedAt,
		};
	});
	const all = withUnresolved(body, rows, (symbol) => ({
		symbol,
		price: null,
		currency: null,
		unit: null,
		updatedAt,
	}));
	return toItems(withWarning(body, all));
}

export async function simplifyLivePrice(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (!simplify.call(this)) return items;
	const body = bodyOf(items, response);
	const rates = asObject(body.rates);
	const requested = String(this.getNodeParameter('liveSymbol', '')).toUpperCase();
	const symbol = requested in rates ? requested : (Object.keys(rates)[0] ?? requested);
	const rate = asObject(rates[symbol]);
	const meta = metaOf(body, symbol);
	const row: IDataObject = {
		symbol,
		price: orNull(rate.rate),
		bid: orNull(rate.bid),
		ask: orNull(rate.ask),
		currency: orNull(meta.quote),
		unit: orNull(meta.unit),
		updatedAt: toIso(body.timestamp),
	};
	if (rate.gram !== undefined) row.pricePerGram = rate.gram;
	if (rate.tola !== undefined) row.pricePerTola = rate.tola;
	if (rate.carats && typeof rate.carats === 'object') {
		row.pricePerGramByCarat = Object.fromEntries(
			Object.entries(asObject(rate.carats)).map(([key, value]) => [
				key.replace(/_per_gram$/, ''),
				value,
			]),
		);
	}
	return toItems(withWarning(body, [row]));
}

export async function splitHistoricalPrices(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (!simplify.call(this)) return items;
	const body = bodyOf(items, response);
	const rows: Rows = Object.entries(asObject(body.rates)).map(([symbol, value]) => ({
		symbol,
		date: orNull(asObject(value).date ?? body.date),
		...ohlc(value),
	}));
	return toItems(
		withUnresolved(body, rows, (symbol) => ({ symbol, date: orNull(body.date), ...NO_OHLC })),
	);
}

export async function splitPriceHistory(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (!simplify.call(this)) return items;
	const body = bodyOf(items, response);
	const byDate = asObject(body.rates);
	const rows: Rows = [];
	for (const date of Object.keys(byDate).sort()) {
		for (const [symbol, value] of Object.entries(asObject(byDate[date]))) {
			rows.push({ date, symbol, ...ohlc(value) });
		}
	}
	return toItems(withUnresolved(body, rows, (symbol) => ({ date: null, symbol, ...NO_OHLC })));
}

export async function splitPriceChanges(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (!simplify.call(this)) return items;
	const body = bodyOf(items, response);
	const range = { startDate: orNull(body.startDate), endDate: orNull(body.endDate) };
	const rows: Rows = Object.entries(asObject(body.rates)).map(([symbol, value]) => {
		const r = asObject(value);
		return {
			symbol,
			...range,
			startPrice: orNull(r.startRate),
			endPrice: orNull(r.endRate),
			change: orNull(r.change),
			changePercent: orNull(r.changePercent),
		};
	});
	return toItems(
		withUnresolved(body, rows, (symbol) => ({
			symbol,
			...range,
			startPrice: null,
			endPrice: null,
			change: null,
			changePercent: null,
		})),
	);
}

const intradayRows = (body: IDataObject, fallbackSymbol: string): Rows => {
	const symbol = String(body.symbol ?? fallbackSymbol);
	const meta = metaOf(body, symbol);
	const rows: Rows = Object.entries(asObject(body.rates)).map(([time, price]) => ({
		symbol,
		time,
		price: orNull(price),
		currency: orNull(meta.quote),
		unit: orNull(meta.unit),
		interval: orNull(body.interval),
	}));
	// Only substitutions reach here (an unknown symbol is a 404), so no rows are added.
	const substituted = Object.fromEntries(
		Object.entries(asObject(body.unresolved)).filter(
			([, info]) => typeof asObject(info).resolvedTo === 'string',
		),
	);
	return withUnresolved({ unresolved: substituted }, rows, () => ({}));
};

// The intraday endpoint returns at most 100 prices per call plus `nextStartTime`.
// Follow it until the limit is reached or the day ends.
const MAX_INTRADAY_PAGES = 30;

export async function paginateIntraday(
	this: IExecutePaginationFunctions,
	requestData: DeclarativeRestApiSettings.ResultOptions,
): Promise<INodeExecutionData[]> {
	const returnAll = this.getNodeParameter('returnAll', false) as boolean;
	const limit = returnAll
		? Number.POSITIVE_INFINITY
		: (this.getNodeParameter('limit', 50) as number);
	const fallbackSymbol = String(this.getNodeParameter('intradaySymbol', '')).toUpperCase();
	const qs: IDataObject = { ...(requestData.options.qs ?? {}) };
	const rows: Rows = [];
	for (let page = 0; page < MAX_INTRADAY_PAGES; page++) {
		const [first] = await this.makeRoutingRequest({
			...requestData,
			options: { ...requestData.options, qs: { ...qs } },
		});
		const body = asObject(first?.json);
		rows.push(...intradayRows(body, fallbackSymbol));
		const next = body.nextStartTime;
		if (rows.length >= limit || typeof next !== 'string' || next === '') break;
		qs.startTime = next;
	}
	return toItems(returnAll ? rows : rows.slice(0, limit));
}

export async function addRemainingRequests(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	const body = bodyOf(items, response);
	const quota = typeof body.quota === 'number' ? body.quota : null;
	const used = typeof body.used === 'number' ? body.used : null;
	return toItems([
		{
			plan: orNull(body.plan),
			quota,
			used,
			remaining: quota !== null && used !== null ? quota - used : null,
		},
	]);
}
