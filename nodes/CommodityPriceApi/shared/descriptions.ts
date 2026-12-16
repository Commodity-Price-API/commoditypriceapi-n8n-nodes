import type { ILoadOptions, INodeProperties, INodePropertyOptions } from 'n8n-workflow';

export const SYMBOLS_URL = 'https://commoditypriceapi.com/symbols';

const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

/** Loads the commodity list from GET /symbols (active symbols only). */
const symbolListRouting = (extraCondition = ''): ILoadOptions => ({
	routing: {
		request: { method: 'GET', url: '/symbols' },
		output: {
			postReceive: [
				{ type: 'rootProperty', properties: { property: 'symbols' } },
				{
					type: 'filter',
					properties: {
						pass: `={{ (!$responseItem.status || $responseItem.status === "active")${extraCondition} }}`,
					},
				},
				{
					type: 'setKeyValue',
					properties: {
						name: '={{ $responseItem.name + " (" + $responseItem.symbol + ")" }}',
						value: '={{ $responseItem.symbol }}',
					},
				},
				{ type: 'sort', properties: { key: 'name' } },
			],
		},
	},
});

export const symbolsField = (operation: string[]): INodeProperties => ({
	displayName: 'Commodity Names or IDs',
	name: 'symbols',
	type: 'multiOptions',
	required: true,
	default: [],
	typeOptions: { loadOptions: symbolListRouting() },
	displayOptions: show('price', operation),
	description: `Commodities to get, for example Gold (XAU). Basic plans allow up to 5 per request, Standard 10 and Advanced 20. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>. <a href="${SYMBOLS_URL}">See all symbols</a>.`,
	routing: {
		send: {
			type: 'query',
			property: 'symbols',
			value:
				'={{ (Array.isArray($value) ? $value : String($value).split(",")).map(s => String(s).trim().toUpperCase()).filter(s => s).join(",") }}',
		},
	},
});

export const intradaySymbolField: INodeProperties = {
	displayName: 'Commodity Name or ID',
	name: 'intradaySymbol',
	type: 'options',
	required: true,
	default: '',
	typeOptions: {
		loadOptions: symbolListRouting(
			' && ["PER_SECOND", "PER_MINUTE", "PER_10_MINUTES"].includes($responseItem.updateInterval)',
		),
	},
	displayOptions: show('price', ['getIntraday']),
	description:
		'Only commodities updated at least every 10 minutes have intraday prices. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	routing: {
		send: {
			type: 'query',
			property: 'symbols',
			value: '={{ String($value).trim().toUpperCase() }}',
		},
	},
};

export const LIVE_SYMBOLS: INodePropertyOptions[] = [
	{ name: 'Brent Crude Oil, Front-Month Futures (BRENTOIL-FUT)', value: 'BRENTOIL-FUT' },
	{ name: 'Brent Crude Oil, Spot (BRENTOIL-SPOT)', value: 'BRENTOIL-SPOT' },
	{ name: 'Copper, Front-Month Futures (XCU-FUT)', value: 'XCU-FUT' },
	{ name: 'Copper, Spot (XCU-SPOT)', value: 'XCU-SPOT' },
	{ name: 'Gold (XAU)', value: 'XAU' },
	{ name: 'Palladium (XPD)', value: 'XPD' },
	{ name: 'Platinum (XPT)', value: 'XPT' },
	{ name: 'Silver (XAG)', value: 'XAG' },
	{ name: 'WTI Crude Oil, Front-Month Futures (WTIOIL-FUT)', value: 'WTIOIL-FUT' },
	{ name: 'WTI Crude Oil, Spot (WTIOIL-SPOT)', value: 'WTIOIL-SPOT' },
];

const toApiDate = '={{ String($value).slice(0, 10) }}';

export const dateField = (
	name: string,
	displayName: string,
	property: string,
	operation: string[],
	description: string,
): INodeProperties => ({
	displayName,
	name,
	type: 'dateTime',
	required: true,
	default: '',
	displayOptions: show('price', operation),
	description,
	routing: { send: { type: 'query', property, value: toApiDate } },
});

export const quoteOption: INodeProperties = {
	displayName: 'Currency',
	name: 'quote',
	type: 'string',
	default: '',
	placeholder: 'EUR',
	description:
		'Three-letter currency code to return prices in, such as EUR or INR. Leave empty for each commodity’s own currency (usually USD). Needs the Standard plan or higher.',
	routing: {
		send: {
			type: 'query',
			property: 'quote',
			value: '={{ String($value).trim().toUpperCase() }}',
		},
	},
};

export const simplifyField = (operation: string[], description: string): INodeProperties => ({
	displayName: 'Simplify',
	name: 'simplify',
	type: 'boolean',
	default: true,
	displayOptions: show('price', operation),
	description,
});
