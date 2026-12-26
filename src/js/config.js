// Central configuration for Himani Villa.
//
// IMPORTANT: The WhatsApp number below is a PLACEHOLDER sourced from a public
// Justdial listing for "Himani Villa Pg and Homestay". It has not been confirmed
// by the owner. Replace `whatsappNumber` with the owner-confirmed number in
// international format (country code + number, digits only) before launch.
// Every WhatsApp link on the site is generated from this file.

export const siteConfig = {
  name: 'Himani Villa PG & Homestay',
  whatsappNumber: '918105045478',
  defaultMessage:
    "Hello Himani Villa, I'd like to know more about staying with you in Dehradun.",

  messages: {
    general:
      "Hello Himani Villa, I'd like to know more about staying with you in Dehradun.",
    pgDouble:
      "Hello Himani Villa, I'm interested in a Double Sharing PG room. Could you share availability, current photos and the next steps?",
    pgTriple:
      "Hello Himani Villa, I'm interested in a Triple Sharing PG room. Could you share availability, current photos and the next steps?",
    homestay:
      "Hello Himani Villa, I'd like to check homestay availability and daily rates for my dates.",
    directions:
      'Hello Himani Villa, could you please help me with directions to the property?',
    photos:
      'Hello Himani Villa, could you please share current photos of the rooms?',
  },
};

export function buildWhatsAppLink(key = 'general') {
  const message = siteConfig.messages[key] || siteConfig.defaultMessage;
  const text = encodeURIComponent(message);
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${text}`;
}
