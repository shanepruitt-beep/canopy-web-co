export const businessSchema = {
  type: 'object',
  properties: {
    business_name: { type: 'string' },
    tagline: {
      type: 'string',
      description: 'Short punchy tagline for the hero section, e.g. "Trusted Tree Care Across the Ozarks"',
    },
    phone: { type: 'string', description: 'Formatted phone number, e.g. (555) 018-2947' },
    phone_href: { type: 'string', description: 'tel: link value, e.g. +15550182947' },
    email: { type: 'string' },
    address: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        state: { type: 'string', description: '2-letter state abbreviation' },
        service_area: {
          type: 'array',
          items: { type: 'string' },
          description: 'Cities/towns served, city names only',
        },
      },
      required: ['city', 'state', 'service_area'],
      additionalProperties: false,
    },
    hours: {
      type: 'object',
      properties: {
        standard: { type: 'string', description: 'e.g. "Mon-Sat 7:00 AM - 6:00 PM"' },
        emergency_available: { type: 'boolean' },
        emergency_note: { type: 'string', description: 'e.g. "24/7 emergency storm response", or explain if not offered' },
      },
      required: ['standard', 'emergency_available', 'emergency_note'],
      additionalProperties: false,
    },
    years_in_business: {
      anyOf: [{ type: 'integer' }, { type: 'null' }],
      description: 'Only a number if stated or calculable from the research (e.g. "since 2009" this year). null if not mentioned, never a guess or a default of 0.',
    },
    license_number: { type: 'string' },
    insurance_info: { type: 'string' },
    certifications: { type: 'array', items: { type: 'string' } },
    services_offered: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          slug: { type: 'string', description: 'kebab-case slug' },
          description: { type: 'string' },
          signs_you_need_it: { type: 'string' },
        },
        required: ['name', 'slug', 'description', 'signs_you_need_it'],
        additionalProperties: false,
      },
    },
    unique_selling_points: { type: 'array', items: { type: 'string' } },
    reviews: {
      type: 'array',
      description: 'Real reviews only, from the research notes. Empty array if none were provided.',
      items: {
        type: 'object',
        properties: {
          reviewer_name: { type: 'string' },
          rating: { type: 'integer' },
          quote: { type: 'string' },
        },
        required: ['reviewer_name', 'rating', 'quote'],
        additionalProperties: false,
      },
    },
    business_story: { type: 'string' },
    social_links: {
      type: 'object',
      properties: {
        facebook: { type: 'string', description: 'Empty string if unknown' },
        google_business_profile: { type: 'string', description: 'Empty string if unknown' },
      },
      required: ['facebook', 'google_business_profile'],
      additionalProperties: false,
    },
    logo: { type: 'null' },
  },
  required: [
    'business_name', 'tagline', 'phone', 'phone_href', 'email', 'address', 'hours',
    'years_in_business', 'license_number', 'insurance_info', 'certifications',
    'services_offered', 'unique_selling_points', 'reviews', 'business_story',
    'social_links', 'logo',
  ],
  additionalProperties: false,
};
