import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class CommodityPriceApi implements ICredentialType {
	name = 'commodityPriceApi';

	displayName = 'CommodityPriceAPI API';

	icon: Icon = {
		light: 'file:../icons/commoditypriceapi.svg',
		dark: 'file:../icons/commoditypriceapi.dark.svg',
	};

	documentationUrl = 'https://commoditypriceapi.com/docs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'Your API key from the CommodityPriceAPI dashboard at https://commoditypriceapi.com/dashboard',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'x-api-key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.commoditypriceapi.com/v3',
			url: '/usage',
			method: 'GET',
		},
	};
}
