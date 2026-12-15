/**
 * ADR-0025 R7: a description for each picture the import brings over, written by Claude from
 * the pictures themselves. The owner can change any of them in Payload, and the import then
 * leaves that picture alone. Keyed by Sanity's picture ID, or the stock photo's ID.
 */
export const ALT_TEXT: Record<string, string> = {
  // Service pictures
  'image-d08cb031ce2794f4a86d6271b8744e16dd6d1338-1200x896-jpg':
    'A business meeting around a boardroom table, with the Dubai skyline in the windows behind',
  'image-5cdf785c2cd64038b58131a8b66f7cfb194b71e7-1200x896-jpg':
    'A UAE passport and residence visa beside an approved visa letter on a desk',
  'image-5146789905e51aa45fc06906c106bf0e4e0a1f3f-1200x896-jpg':
    'Downtown Dubai and the Burj Khalifa from above at sunset',
  'image-1130a023369f2453dd1d8b0b8aec722df654ae21-1200x801-avif':
    'A bright, empty office corridor with glass meeting rooms and a kitchen area',
  'image-5f984989e3927195058f8dd6dd50e15c28aa36bd-1200x800-avif':
    'A person using a laptop showing a revenue report, next to a phone and a notebook',
  'image-ad2095865b8a7ded4e7b794e74e9a8015d7ed33b-1200x675-avif':
    'A group of people sitting side by side with their arms around each other, looking at the view',
  'image-c81222e05bedeab63649a9919c59323dd1cb8d9c-1200x855-avif':
    'A laptop on a desk showing a marketing dashboard with charts',

  // Home page
  'image-9839f65d91a60abbadf546b0e55efefb0d27e1d6-1376x768-jpg':
    'Sheikh Zayed Road at dusk, with the Museum of the Future and the Emirates Towers',
  'image-f239c843e63f63e5707731d358ce773357bbe32e-1376x768-jpg':
    'Dubai Marina towers reflected in the water at dusk',
  'image-1d5ec8dabbe4a2793d113f91630949f5f352695e-1376x768-jpg':
    'Yachts in Dubai Marina in front of a row of towers at dusk',
  'image-d6d8c918dba78f916d71d4dc44b5555023f084c1-1376x768-jpg':
    'The Dubai Water Canal at dusk, with the Burj Al Arab in the distance',
  'image-2f40b9fa71e0aaa3d9b3080e980dee2bf313686e-1376x768-jpg':
    'Palm Jumeirah and the Dubai coastline from the air at sunset',
  'image-ac8335234ab83b17e8444230fc71151a637085a5-896x1200-jpg':
    'Two business people shaking hands over a marble desk in an office overlooking the city',
  'image-fba19cbf8434f0b18b062976cc07272dd49b4a11-1200x1798-avif':
    'A smiling woman holding a laptop, sitting by an office window',
  'image-c2c2ef87fda17d99596012babf6aef6841dddd9b-738x940-jpg':
    'Irfan, founder of Signature Foodstuff Trading',

  // Draft posts (ADR-0025 R6)
  'image-450df9c6c04c37717355e8ae16c1d430d170e253-1200x800-avif':
    'A hand holding a phone calculator over a folder of paperwork',
  'image-415d7b99dde49b86a400ee239dabfebdee998e2c-1200x1800-avif':
    'A smiling man in a white T-shirt',
  'image-fb593a9b6002910f7770525bb5bf744e36abc338-1200x800-avif':
    'Four friends with their arms around each other, watching the sun set over hills',
  'image-357145e1f185363c496cce521756eb76ea273636-1200x800-avif':
    'A man in a dark T-shirt, half in shadow, in black and white',

  // About page
  'image-59a25413c975c18503d7f2943515325129839bfa-1200x896-jpg':
    'A team planning together around a table covered in sticky notes and laptops',
  'image-ac119cee50be0920f0ecaed2a1500fbaae245dc4-1200x896-jpg':
    'A team talking on sofas in an office lounge with the Dubai skyline behind',
  'image-bcf537f59d11505a6782c8daeda93c3117a4868c-1200x896-jpg':
    'Three colleagues going through a report and a laptop at a desk by the window',
  'image-fa5be390a7975c99ad7052b5f738554e5cfaa8b6-1200x896-jpg':
    'Two smiling businesswomen standing in a glass office at sunset',
  'image-76564588637d38b73ef5273b3230276c88289dd2-800x533-avif':
    'The Dubai skyline and its road junctions at sunrise',
  'image-6762607942c0aa27618152d527e04ddf791477cb-800x600-avif':
    'The Burj Khalifa under a blue sky, framed by palm trees',
  'image-140e6d209a8abbbece317db40e783c004c812a18-800x533-avif':
    'Looking up at glass skyscrapers against the sky',
  'image-7b3612b663d101e2dd6aab6ba562bd4f8c5e9675-800x1200-avif':
    'The Burj Al Arab seen from the beach',

  // Logo
  'image-b6101360f95f39f8d9d0143b0e552e1f25078ee5-719x184-png': 'Emirate Hub',

  // Stock photos the website shows (REQ-024)
  'photo-1497366216548-37526070297c':
    'A bright, empty office corridor with glass meeting rooms and a kitchen area',
  'photo-1486406146926-c627a92ad1ab': 'Looking up at glass skyscrapers against the sky',
}
