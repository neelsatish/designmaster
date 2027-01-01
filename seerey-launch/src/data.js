// Every word, price and link here is from seerey-blr.in, read on 1 January 2027.
export const SITE = 'https://seerey-blr.in'
export const WHATSAPP = 'https://wa.me/917411888073?text=Hi%2C%20welcome%20to%20Seerey.%20Please%20let%20us%20know%20how%20we%20can%20help%20you'

export const shelf = [
  ['Kanchipuram Silk Sarees', 'kanchi-silk-sarees', 's-kanchi'],
  ['Kanchipuram Silk Cotton Sarees', 'kanchi-silk-cotton-sarees', 's-cotton'],
  ['Gadwal Silk Sarees', 'gadwal-silk-sarees', 's-gadwal'],
  ['Ilkal Silk Sarees', 'ilkal-silk-sarees', 's-ilkal'],
  ['Mysore Crepe Sarees', 'mysore-crepe-sarees', 's-mysore'],
  ['Paithani Sarees', 'paithani-sarees', 's-paithani'],
]

export const more = [
  ['Swarnachari Baluchari Silk Sarees', 'swarnachari-baluchari-silk-sarees'],
  ['Sambalpuri Behrampuri Silk Sarees', 'sambalpuri-behrampuri-silk-sarees'],
  ['Bishnupuri Kolakhetra Silk Sarees', 'bishnupuri-kolakhetra-silk-sarees'],
  ['Maheshwari Silk Cotton Sarees', 'maheshwari-silk-cotton-sarees'],
  ['Jamdani Cotton Sarees', 'jamdani-cotton-sarees'],
]

const long = (colours, kind, sku) =>
  `${colours.toLowerCase().replaceAll(' ', '-')}-contrast-border-${kind}-saree-${sku.toLowerCase()}`
const p = (colours, border, kind, sku, price, slug) => ({
  name: `${colours} ${border} border ${kind} Saree`, sku, price, img: sku.toLowerCase(),
  slug: slug ?? long(colours, kind.toLowerCase().replaceAll(' ', '-'), sku),
})

export const collections = [
  { id: 'kanchi', name: 'Kanchipuram Silk Sarees', slug: 'kanchi-silk-sarees', styles: 32, items: [
    p('Pink and green', 'contrast', 'Kanchipuram Silk', 'KSCPKGR0012', '₹31,500', 'seerey-kanchi-silk-032'),
    p('Green and lavender', 'contrast', 'Kanchipuram Silk', 'KSCGRLV0009', '₹26,000', 'seerey-kanchi-silk-031'),
    p('Black', 'self', 'Kanchipuram Silk', 'KSSBK0024', '₹22,800', 'seerey-kanchi-silk-030'),
    p('Purple', 'self', 'Kanchipuram Silk', 'KSSPR0014', '₹22,800', 'seerey-kanchi-silk-029'),
  ] },
  { id: 'cotton', name: 'Kanchipuram Silk Cotton Sarees', slug: 'kanchi-silk-cotton-sarees', styles: 20, items: [
    p('Purple and teal', 'contrast', 'Kanchipuram Silk Cotton', 'KXCPRTL0018', '₹7,100'),
    p('Cream and yellow', 'contrast', 'Kanchipuram Silk Cotton', 'KXCCRYL0017', '₹7,100'),
    p('Blue and teal', 'contrast', 'Kanchipuram Silk Cotton', 'KXCBLTL0016', '₹7,100'),
    p('Navy and red', 'contrast', 'Kanchipuram Silk Cotton', 'KXCNVRD0015', '₹8,400'),
  ] },
  { id: 'gadwal', name: 'Gadwal Silk Sarees', slug: 'gadwal-silk-sarees', styles: 10, items: [
    p('Green and magenta', 'contrast', 'Gadwal Silk', 'GSCGRMG0010', '₹24,000'),
    p('Green and black', 'contrast', 'Gadwal Silk', 'GSCGRBK0009', '₹21,000'),
    p('Olive and magenta', 'contrast', 'Gadwal Silk', 'GSCOLMG0008', '₹21,000'),
    p('Yellow and black', 'contrast', 'Gadwal Silk', 'GSCYLBK0007', '₹31,500'),
  ] },
  { id: 'ilkal', name: 'Ilkal Silk Sarees', slug: 'ilkal-silk-sarees', styles: 18, items: [
    p('Green and purple', 'contrast', 'Ilkal Silk', 'ISCGRPR0019', '₹11,400'),
    p('Grey and purple', 'contrast', 'Ilkal Silk', 'ISCGYPR0018', '₹15,000'),
    p('Red and purple', 'contrast', 'Ilkal Silk', 'ISCRDPR0017', '₹16,300'),
    p('Red and teal', 'contrast', 'Ilkal Silk', 'ISCRDTL0016', '₹11,400'),
  ] },
]

export const help = [
  ['Shipping Policy', 'shipping-policy'], ['Returns & Exchanges', 'returns-and-exchanges'],
  ['Privacy Policy', 'privacy-policy'], ['Terms & Conditions', 'terms-and-conditions'],
  ['Disclaimer', 'disclaimer'], ['FAQs', 'faqs'], ['Contact Us', 'contact'],
]

// focus: which part of the photo stays in view when the screen is narrower than it
export const cloths = [
  { name: 'Crimson', src: 'cloth-crimson', focus: 0.5 },
  { name: 'Leaf green', src: 'cloth-jasmine', focus: 0.46 },
  { name: 'Lavender', src: 'cloth-lavender', focus: 0.5 },
]
