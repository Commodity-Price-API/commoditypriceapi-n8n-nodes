import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { accountDescription } from './resources/account';
import { priceDescription } from './resources/price';
import { symbolDescription } from './resources/symbol';

export class CommodityPriceApi implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'CommodityPriceAPI',
		name: 'commodityPriceApi',
		icon: {
			light: 'file:../../icons/commoditypriceapi.svg',
			dark: 'file:../../icons/commoditypriceapi.dark.svg',
		},
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Get live and historical prices of gold, silver, oil, metals, energy and agricultural commodities',
		defaults: {
			name: 'CommodityPriceAPI',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'commodityPriceApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: 'https://api.commoditypriceapi.com/v3',
			headers: {
				Accept: 'application/json',
				'X-CPA-Client': 'n8n/1',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Account',
						value: 'account',
					},
					{
						name: 'Price',
						value: 'price',
					},
					{
						name: 'Symbol',
						value: 'symbol',
					},
				],
				default: 'price',
			},
			...priceDescription,
			...symbolDescription,
			...accountDescription,
		],
	};
}
