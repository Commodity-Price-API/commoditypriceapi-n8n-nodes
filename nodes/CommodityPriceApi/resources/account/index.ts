import type { INodeProperties } from 'n8n-workflow';
import { addRemainingRequests } from '../../shared/transform';

export const accountDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Get Usage',
				value: 'getUsage',
				action: 'Get API usage',
				description: 'Get your plan, monthly request quota and the requests used so far',
				routing: {
					request: { method: 'GET', url: '/usage' },
					output: { postReceive: [addRemainingRequests] },
				},
			},
		],
		default: 'getUsage',
	},
];
