import { WHATSAPP_CONFIG, type CartItem } from '../types';

export function buildCartWhatsAppMessage(items: CartItem[], customerName?: string): string {
  const productBlocks = items.map(
    (item) => `Product Name: ${item.name}\nQuantity: ${item.quantity}`
  );

  const lines: string[] = [
    'Hello! I am interested in ordering the following products:',
    '',
    productBlocks.join('\n\n'),
    '',
    'Please share further details about these products.',
  ];

  const trimmedName = customerName?.trim();
  if (trimmedName) {
    lines.push('', `Customer Name: ${trimmedName}`);
  }

  return lines.join('\n');
}

export function buildCartWhatsAppUrl(items: CartItem[], customerName?: string): string {
  const message = buildCartWhatsAppMessage(items, customerName);
  return `${WHATSAPP_CONFIG.baseUrl}?text=${encodeURIComponent(message)}`;
}

export function buildDirectInquiryUrl(productName?: string): string {
  const message = productName
    ? `Hello! I am interested in ordering the following products:\n\nProduct Name: ${productName}\nQuantity: 1\n\nPlease share further details about these products.`
    : 'Hello! I would like to inquire about your bean bag and lounge seating catalog.';
  return `${WHATSAPP_CONFIG.baseUrl}?text=${encodeURIComponent(message)}`;
}
