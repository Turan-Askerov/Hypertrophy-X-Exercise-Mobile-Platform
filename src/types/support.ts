export type SupportTicketCategory = 'feature_request' | 'help' | 'bug_report';

export type CreateSupportTicketRequest = {
  category: SupportTicketCategory;
  message: string;
  subject?: string;
  metadata?: Record<string, string>;
  attachment_data?: string | null;
  attachment_name?: string;
};

export type CreateSupportTicketResponse = {
  success: boolean;
  message: string;
  ticket: {
    id: number;
    category: SupportTicketCategory;
    status: string;
    created_at: string;
  };
};
