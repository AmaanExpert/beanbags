import { WHATSAPP_CONFIG } from '../types';
export function buildCartWhatsAppMessage(items, customerName) {
    const productBlocks = items.map((item) => `Product Name: ${item.name}\nQuantity: ${item.quantity}`);
    const lines = [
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
export function buildCartWhatsAppUrl(items, customerName) {
    const message = buildCartWhatsAppMessage(items, customerName);
    return `${WHATSAPP_CONFIG.baseUrl}?text=${encodeURIComponent(message)}`;
}
export function buildDirectInquiryUrl(productName) {
    const message = productName
        ? `Hello! I am interested in ordering the following products:\n\nProduct Name: ${productName}\nQuantity: 1\n\nPlease share further details about these products.`
        : 'Hello! I would like to inquire about your bean bag and lounge seating catalog.';
    return `${WHATSAPP_CONFIG.baseUrl}?text=${encodeURIComponent(message)}`;
}
