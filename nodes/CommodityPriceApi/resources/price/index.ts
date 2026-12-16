import type { INodeProperties } from 'n8n-workflow';
import {
	LIVE_SYMBOLS,
	dateField,
	intradaySymbolField,
	quoteOption,
	simplifyField,
	symbolsField,
} from '../../shared/descriptions';
import {
	simplifyLivePrice,
	splitHistoricalPrices,
	paginateIntraday,
	splitLatestPrices,
	splitPriceChanges,
	splitPriceHistory,
} from '../../shared/transform';

const showFor = (operation: string[]) => ({ show: { resource: ['price'], operation } });

const INTERVALS = ['1m', '5m', '10m', '15m', '30m', '45m', '1h', '2h', '4h', '8h', '12h', '1d'];

const intervalLabel = (value: string): string => {
	const n = value.slice(0, -1);
	const unit = { m: 'Minute', h: 'Hour', d: 'Day' }[value.slice(-1)] ?? '';
	return `${n} ${unit}${n === '1' ? '' : 's'}`;
};

export const priceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['price'] } },
		options: [
			{
				name: 'Get Historical Prices',
				value: 'getHistorical',
				action: 'Get historical prices',
				description: 'Get open, high, low and close prices on a past date',
				routing: {
					request: { method: 'GET', url: '/rates/historical' },
					output: { postReceive: [splitHistoricalPrices] },
				},
			},
			{
				name: 'Get Intraday Prices',
				value: 'getIntraday',
				action: 'Get intraday prices',
				description:
					'Get prices of one commodity through a single UTC day at a chosen interval (Advanced plan and above)',
				routing: {
					request: { method: 'GET', url: '/rates/intraday' },
					send: { paginate: true },
					operations: { pagination: paginateIntraday },
				},
			},
			{
				name: 'Get Latest Prices',
				value: 'getLatest',
				action: 'Get latest prices',
				description: 'Get the latest prices of one or more commodities',
				routing: {
					request: { method: 'GET', url: '/rates/latest' },
					output: { postReceive: [splitLatestPrices] },
				},
			},
			{
				name: 'Get Live Price',
				value: 'getLive',
				action: 'Get a live price with bid and ask',
				description:
					'Get the live price, bid and ask of gold, silver, platinum, palladium, oil or copper',
				routing: {
					request: {
						method: 'GET',
						url: '=/rates/latest/{{ toPathSegment($parameter.liveSymbol) }}',
					},
					output: { postReceive: [simplifyLivePrice] },
				},
			},
			{
				name: 'Get Price Change',
				value: 'getChange',
				action: 'Get price changes between two dates',
				description: 'Get how much prices changed between two dates (Standard plan and above)',
				routing: {
					request: { method: 'GET', url: '/rates/fluctuation' },
					output: { postReceive: [splitPriceChanges] },
				},
			},
			{
				name: 'Get Price History',
				value: 'getHistory',
				action: 'Get daily price history',
				description:
					'Get daily open, high, low and close prices between two dates, up to 365 days (Standard plan and above)',
				routing: {
					request: { method: 'GET', url: '/rates/time-series' },
					output: { postReceive: [splitPriceHistory] },
				},
			},
		],
		default: 'getLatest',
	},

	// Commodities
	symbolsField(['getLatest', 'getHistorical', 'getHistory', 'getChange']),
	{
		displayName: 'Commodity',
		name: 'liveSymbol',
		type: 'options',
		required: true,
		default: 'XAU',
		options: LIVE_SYMBOLS,
		displayOptions: showFor(['getLive']),
		description: 'Live prices with bid and ask are available for these 10 commodities',
	},
	intradaySymbolField,

	// Dates
	dateField(
		'date',
		'Date',
		'date',
		['getHistorical'],
		'A past date. If that day has no price, the nearest earlier price is returned.',
	),
	dateField(
		'startDate',
		'Start Date',
		'startDate',
		['getHistory', 'getChange'],
		'First day of the range',
	),
	dateField(
		'endDate',
		'End Date',
		'endDate',
		['getHistory', 'getChange'],
		'Last day of the range. Price history allows up to 365 days.',
	),

	// Intraday
	{
		displayName: 'Interval',
		name: 'interval',
		type: 'options',
		required: true,
		default: '1h',
		options: INTERVALS.map((value) => ({ name: intervalLabel(value), value })),
		displayOptions: showFor(['getIntraday']),
		description:
			'Time between prices. Commodities updated every 10 minutes accept 10 minutes, 30 minutes and longer.',
		routing: { send: { type: 'query', property: 'interval' } },
	},
	dateField('intradayDate', 'Date', 'date', ['getIntraday'], 'A UTC day, today or earlier'),
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: showFor(['getIntraday']),
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 1 },
		displayOptions: {
			show: { resource: ['price'], operation: ['getIntraday'], returnAll: [false] },
		},
		description: 'Max number of results to return',
	},

	// Options
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: showFor(['getLatest']),
		options: [quoteOption],
	},
	{
		displayName: 'Options',
		name: 'liveOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: showFor(['getLive']),
		options: [
			{
				displayName: 'Also Return Price Per',
				name: 'include',
				type: 'options',
				default: 'gram',
				options: [
					{ name: 'Gram', value: 'gram' },
					{ name: 'Gram for Each Carat, 24k to 8k (Gold Only)', value: 'carat' },
					{ name: 'Tola', value: 'tola' },
				],
				description: 'Works for gold, silver, platinum and palladium only',
				routing: { send: { type: 'query', property: 'include' } },
			},
			quoteOption,
		],
	},
	{
		displayName: 'Options',
		name: 'intradayOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: showFor(['getIntraday']),
		options: [
			{
				displayName: 'Start Time (UTC)',
				name: 'startTime',
				type: 'string',
				default: '',
				placeholder: '14:00',
				description: 'Time of day to start from, as HH:mm in UTC. Leave empty to start at 00:00.',
				routing: { send: { type: 'query', property: 'startTime' } },
			},
		],
	},

	// Output
	simplifyField(
		['getLatest', 'getHistorical', 'getHistory', 'getChange'],
		'Whether to return one item per commodity (and per day for price history) instead of the raw API response',
	),
	simplifyField(['getLive'], 'Whether to return a flat item instead of the raw API response'),
];
