import type { INodeProperties } from 'n8n-workflow';

const showForGetMany = { show: { resource: ['symbol'], operation: ['getAll'] } };

export const symbolDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['symbol'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many symbols',
				description: 'Get the commodities you can request, with their units and currencies',
				routing: {
					request: { method: 'GET', url: '/symbols' },
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'symbols' } }],
					},
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: showForGetMany,
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 1 },
		displayOptions: { show: { resource: ['symbol'], operation: ['getAll'], returnAll: [false] } },
		description: 'Max number of results to return',
		routing: { output: { maxResults: '={{ $value }}' } },
	},
];
