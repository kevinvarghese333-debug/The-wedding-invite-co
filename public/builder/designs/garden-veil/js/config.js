/* Garden Veil · everything a couple changes lives here. The builder replaces this file with the couple's own settings. */
window.INVITE = {
  couple: { one: 'Elsa', two: 'Abel' },
  wedding: {
    start: '2027-04-24T15:30:00+05:30',
    end: '2027-04-24T22:00:00+05:30',
    place: 'Kumarakom · Kerala',
    timezone: 'Asia/Kolkata'
  },
  photo: 'img/couple.jpg',
  opening: {
    kicker: 'Wedding invitation',
    title: "We'd be so happy to celebrate this day with you",
    line: 'Having you near on our day would mean the world to us. Brush the petals away to find us.'
  },
  veil: { kicker: 'Together with their families' },
  families: {
    blessing: 'With the blessings of God and our families',
    one: { name: 'Elsa Maria Jose', parents: 'daughter of Mr. Jose Antony & Mrs. Mercy Jose, Aluva' },
    two: { name: 'Abel George Philip', parents: 'son of Mr. George Philip & Mrs. Sheeba George, Kottayam' },
    request: 'request the joy of your presence as they are united in Holy Matrimony'
  },
  events: [
    { name: 'Holy Matrimony', time: '3:30 in the afternoon', place: "St. Mary's Lakeside Church, Kumarakom", map: 'https://www.google.com/maps/search/?api=1&query=church+Kumarakom+Kerala' },
    { name: 'Sunset by the Water', time: '5:30 in the evening', place: 'Fresh lime, photographs and the lake turning gold', map: '' },
    { name: 'Reception', time: '6:30 in the evening', place: 'The Lakeside Lawn, Kumarakom · dinner and dancing under the lights', map: 'https://www.google.com/maps/search/?api=1&query=Kumarakom+lakeside+Kerala' }
  ],
  dress: 'Garden pastels',
  travel: {
    show: true,
    notes: [
      { mapLabel: 'Stay', title: 'Where to stay', text: 'Rooms are held at the Lakeside Cottages for 23 to 25 April. Mention "Elsa & Abel" when you book.' },
      { mapLabel: 'Ceremony', title: 'Getting here', text: 'Cochin International Airport is about 1 hr 45 min by road. Kottayam railway station is 25 minutes away.' },
      { mapLabel: 'Reception', title: 'Between the two', text: 'A short walk along the canal path, or hop on the little ferry from the church jetty.' }
    ]
  },
  faq: [
    { question: 'Are children welcome?', answer: "Of course. Little ones are part of the family and we've planned a quiet corner with games on the lawn." },
    { question: 'What if it rains?', answer: 'The lawn has a covered pavilion by the water, so the evening goes on whatever the sky decides.' },
    { question: 'Can I take photos?', answer: 'Please keep phones away during the ceremony. After that, snap away and share them with us.' },
    { question: 'What should I wear?', answer: 'Garden pastels and light fabrics. April evenings by the lake are warm and breezy.' },
    { question: 'Is there parking?', answer: 'Yes, at both the church and the lawn, with valet in the evening.' }
  ],
  rsvp: {
    deadline: '2027-04-01',
    // replies open WhatsApp to this number (country code, digits only) when there's no endpoint
    whatsapp: '',
    // the builder points this at our RSVP endpoint once the invitation is live
    endpoint: ''
  },
  music: '/builder/music/canon.mp3'
};
