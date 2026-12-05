import type {
  CreateSupportTicketRequest,
  CreateSupportTicketResponse,
} from '../types/support';
import type { ApiCaller } from './create-auth-api.ts';

export function createSupportApi(client: ApiCaller) {
  function createTicket(
    data: CreateSupportTicketRequest,
  ): Promise<CreateSupportTicketResponse> {
    return client.call<CreateSupportTicketResponse>('/api/support/tickets', {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  return { createTicket };
}
