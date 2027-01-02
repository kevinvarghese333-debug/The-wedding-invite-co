/* Studio designs: invitations we made for couples, offered as templates. Each one is the original site
   (in public/builder/designs/<id>) plus its settings file, which couples edit in the builder.
   The sample settings live next to this file as JSON; they were cleaned of real clients' details on import.
   Client-safe: no Node imports. */
import type { Track } from "@/lib/builder/music";
import gardenVeil from "@/lib/builder/designs/garden-veil.json";
import followTheSwans from "@/lib/builder/designs/follow-the-swans.json";
import threadToForever from "@/lib/builder/designs/thread-to-forever.json";
import hillStation from "@/lib/builder/designs/hill-station.json";
import fortGates from "@/lib/builder/designs/fort-gates.json";
import fourLaavan from "@/lib/builder/designs/four-laavan.json";
import kolam from "@/lib/builder/designs/kolam.json";
import palaceDusk from "@/lib/builder/designs/palace-dusk.json";
import seaLanterns from "@/lib/builder/designs/sea-lanterns.json";
import floralSeal from "@/lib/builder/designs/floral-seal.json";
import himalayan from "@/lib/builder/designs/himalayan.json";
import receipts from "@/lib/builder/designs/receipts.json";
import ganeshaDoors from "@/lib/builder/designs/ganesha-doors.json";
import bougainvillea from "@/lib/builder/designs/bougainvillea.json";
import maroonArch from "@/lib/builder/designs/maroon-arch.json";
import cherryBlossom from "@/lib/builder/designs/cherry-blossom.json";
import teakDoors from "@/lib/builder/designs/teak-doors.json";
import lotusPond from "@/lib/builder/designs/lotus-pond.json";
import newYearMoon from "@/lib/builder/designs/new-year-moon.json";
import throughTheArch from "@/lib/builder/designs/through-the-arch.json";
import gildedArch from "@/lib/builder/designs/gilded-arch.json";
import lakePalace from "@/lib/builder/designs/lake-palace.json";
import glassRaised from "@/lib/builder/designs/glass-raised.json";
import manaCourtyard from "@/lib/builder/designs/mana-courtyard.json";
import doveAndLotus from "@/lib/builder/designs/dove-and-lotus.json";
import sunsetSoiree from "@/lib/builder/designs/sunset-soiree.json";
import songAndCity from "@/lib/builder/designs/song-and-city.json";
import twoThreads from "@/lib/builder/designs/two-threads.json";
import fourHearts from "@/lib/builder/designs/four-hearts.json";
import churchBells from "@/lib/builder/designs/church-bells.json";
import templeBell from "@/lib/builder/designs/temple-bell.json";
import blueEnvelope from "@/lib/builder/designs/blue-envelope.json";
import parentsStory from "@/lib/builder/designs/parents-story.json";
import thousandLamps from "@/lib/builder/designs/thousand-lamps.json";
import weddingDrive from "@/lib/builder/designs/wedding-drive.json";

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
export type Config = { [k: string]: Json };

export type Design = {
  id: string;
  name: string;
  blurb: string;
  tags: string[];
  /** the global the site reads: window.INVITE or window.CONFIG */
  var: string;
  /** the settings file the site loads, which we replace with the couple's settings */
  file: string;
  sample: Config;
  /** paths into the settings for the summary shown around the builder */
  one: string;
  two: string;
  date: string;
  place?: string;
  /** where RSVPs go: we point it at our endpoint */
  endpoint?: string;
  /** a "this is a demo" switch some designs have, turned off when live */
  demo?: string;
  /** the music file setting */
  music?: string;
  /** the design's own song: the sample and new drafts start on it instead of Canon in D, and its music menu lists it */
  song?: Track;
  /** where the list of functions lives, for guest links that show only some of them (default "events") */
  events?: string;
  /** settings couples shouldn't see or change */
  hide?: string[];
  /** settings picked from a short list, by path: each has a picture in the design's own folder */
  choices?: Record<string, { value: string; label: string; image: string }[]>;
  /** a short note shown at the top of the editor */
  tip?: string;
};

const D = (d: Omit<Design, "var" | "file" | "sample">, json: { var: string; file: string; config: unknown }): Design => ({
  ...d,
  var: json.var,
  file: json.file,
  sample: json.config as Config,
});

const COMMON_HIDE = ["wedding.timezone", "colours"];

export const DESIGNS: Design[] = [
  D(
    {
      id: "garden-veil",
      name: "Garden Veil",
      blurb: "Guests brush painted rose petals off your photograph, then sheer curtains part on a floral arch by the lake at sunset as your names write themselves in gold. A candlelit chandelier countdown, a painted map and an RSVP under fairy lights.",
      tags: ["Christian", "Floral", "Romantic"],
      one: "couple.one",
      two: "couple.two",
      date: "wedding.start",
      place: "wedding.place",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: [...COMMON_HIDE, "rsvp.whatsapp"],
      tip: "Your names, date and place update throughout. Replace the sample photo with one of you two (it sits under the petals, a 4:5 portrait works best). Each event, travel note and question can be edited, added or removed. The three travel notes go with the three pins on the painted map; switch Travel off to hide that section.",
    },
    gardenVeil
  ),
  D(
    {
      id: "thread-to-forever",
      name: "A Thread to Forever",
      blurb: "A burgundy envelope and gold wax seal open onto your photographs and four themed celebrations, with crystal blue Sangeet, sage rituals, yellow Haldi and a grand blush wedding.",
      tags: ["Hindu", "North Indian", "Elegant"],
      one: "couple.one",
      two: "couple.two",
      date: "wedding.start",
      place: "wedding.venue",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["events.art"],
      tip: "Your names and initials update throughout. Replace the three sample photos, edit your wedding introduction and each celebration, and choose your music. Photo focus X/Y use 0–100; zoom uses 100–180. Added celebrations reuse the last event’s artwork; you can move or remove any event.",
    },
    threadToForever
  ),
  D(
    {
      id: "follow-the-swans",
      name: "Follow the Swans",
      blurb: "A watercolor lake, blue hydrangeas and two swans that follow your story. Tangerine lettering, family blessings, every celebration, your photos and music.",
      tags: ["Floral", "Destination", "Romantic", "Story"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "venue.place",
      endpoint: "rsvp.endpoint",
      demo: "rsvp.demo",
      music: "music.file",
      hide: ["wedding.timezone"],
      tip: "Check the wedding date and each celebration's own date and venue. In story text, {one} and {two} automatically use your names. You can hide the story, gallery or family section if you prefer.",
    },
    followTheSwans
  ),

  D(
    {
      id: "hill-station",
      name: "Hill Station Night",
      blurb: "A navy night over the hills, gilded leaves, a Shiva–Parvati medallion and a hot-air balloon over a cottage on a cloud. Each celebration gets its own painting.",
      tags: ["Hindu", "North Indian", "Illustrated"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "route.venue",
      music: "music",
      hide: COMMON_HIDE,
    },
    hillStation
  ),
  D(
    {
      id: "fort-gates",
      name: "Fort Gates",
      blurb: "Guests scroll to swing open carved Rajasthani gates onto a palace garden at sunset, with falling rose petals and a dancing couple.",
      tags: ["Hindu", "Rajasthani", "Illustrated"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "venue.place",
      music: "music",
      hide: COMMON_HIDE,
    },
    fortGates
  ),
  D(
    {
      id: "four-laavan",
      name: "Four Laavan",
      blurb: "Sky lanterns over a sunset as guests scroll through the four laavan of the Anand Karaj, in Gurmukhi and English.",
      tags: ["Sikh", "Punjabi", "Illustrated"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "venue.place",
      music: "music",
      hide: COMMON_HIDE,
    },
    fourLaavan
  ),
  D(
    {
      id: "kolam",
      name: "Kolam",
      blurb: "A kolam draws itself at the doorstep as guests scroll, then blooms into colour. For South Indian weddings, from Nichayathartham to Muhurtham.",
      tags: ["Tamil", "Hindu", "South Indian"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "venue.name",
      music: "music",
      hide: COMMON_HIDE,
    },
    kolam
  ),
  D(
    {
      id: "palace-dusk",
      name: "Palace at Dusk",
      blurb: "A painted palace under a swirling dusk sky and a vintage car that drives guests in. Ganesha blessing, every event and a route map.",
      tags: ["Hindu", "North Indian", "Illustrated"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "route.venue",
      music: "music",
      hide: COMMON_HIDE,
    },
    palaceDusk
  ),
  D(
    {
      id: "sea-lanterns",
      name: "Lanterns by the Sea",
      blurb: "Guests light a lantern to begin, then walk into a sunset beach ceremony full of floating lanterns. Golden frames for every celebration.",
      tags: ["Christian", "Beach", "Destination"],
      one: "couple.groom",
      two: "couple.bride",
      date: "weddingStart",
      place: "venue.name",
      music: "music",
    },
    seaLanterns
  ),
  D(
    {
      id: "floral-seal",
      name: "Floral Seal",
      blurb: "Break a wax seal to open peonies and roses. A countdown, the day's timeline, your song and RSVP, in several languages.",
      tags: ["Classic", "Floral", "Multilingual"],
      one: "couple.groom.first",
      two: "couple.bride.first",
      date: "event.start",
      place: "event.place",
      endpoint: "rsvp.endpoint",
      music: "music.file",
      hide: ["music.appleTrackId", "music.link", "music.seconds", "rsvp.email", "defaultLanguage"],
    },
    floralSeal
  ),
  D(
    {
      id: "himalayan",
      name: "Himalayan Procession",
      blurb: "Ring a temple bell, then join a painted procession up to a mountain temple. Families, celebrations, a gallery and RSVP.",
      tags: ["Hindu", "Mountains", "Illustrated"],
      one: "bride",
      two: "groom",
      date: "weddingAt",
      place: "map.label",
      music: "music",
    },
    himalayan
  ),
  D(
    {
      id: "receipts",
      name: "We Kept the Receipts",
      blurb: "Untie the bow, watch two lines draw a heart, then print your story as receipts. Playful, hand-drawn and very you.",
      tags: ["Modern", "Playful", "Story"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "wedding.place",
      endpoint: "rsvp.endpoint",
      demo: "rsvp.demo",
      hide: ["wedding.timezone", "rsvp.email"],
    },
    receipts
  ),
  D(
    {
      id: "ganesha-doors",
      name: "Ganesha Doors",
      blurb: "Guests touch carved temple doors to receive Ganesha's blessing with the Vakratunda shloka, then see every ceremony.",
      tags: ["Hindu", "Traditional", "Devotional"],
      one: "couple.bride.first",
      two: "couple.groom.first",
      date: "wedding.start",
      place: "wedding.place",
    },
    ganeshaDoors
  ),
  D(
    {
      id: "bougainvillea",
      name: "Bougainvillea Arch",
      blurb: "A ribboned card opens to your initials drawn in gold, then stone pillars wrapped in bougainvillea, your story in photo chapters, a heart-shaped trail through the day and a blessings wall.",
      tags: ["Christian", "Church", "Story"],
      one: "groom.name",
      two: "bride.name",
      date: "date",
      place: "welcomePlace",
      endpoint: "sheetUrl",
      music: "music",
      hide: ["info.forecast", "wallSeed"],
    },
    bougainvillea
  ),
  D(
    {
      id: "cherry-blossom",
      name: "Cherry Blossom",
      blurb: "Pink blossoms and a hummingbird on white paper. Guests break a wax seal with your initials and walk through a garden; replies fly away with a bird.",
      tags: ["Christian", "Floral", "Romantic"],
      one: "couple.first",
      two: "couple.second",
      date: "weddingStart",
      endpoint: "rsvpEndpoint",
      music: "music",
    },
    cherryBlossom
  ),
  D(
    {
      id: "maroon-arch",
      name: "Maroon Arch",
      blurb: "A Mughal arch in gold on deep maroon with paisleys. Break the seal with your initials to reveal the celebrations, the venue and your photos.",
      tags: ["Hindu", "North Indian", "Elegant"],
      one: "couple.bride",
      two: "couple.groom",
      date: "weddingStart",
      place: "venue.name",
      endpoint: "rsvp.endpoint",
      music: "music",
    },
    maroonArch
  ),
  D(
    {
      id: "teak-doors",
      name: "Teak Doors",
      blurb: "Carved teak doors open with a temple bell. Every illustration is hand-drawn, and each celebration has its own reveal: an envelope, a ring box, a dhol, a lamp.",
      tags: ["Hindu", "North Indian", "Illustrated"],
      one: "bride",
      two: "groom",
      date: "events[3].date",
      endpoint: "rsvpEndpoint",
      music: "music",
    },
    teakDoors
  ),
  D(
    {
      id: "lotus-pond",
      name: "Lotus Pond",
      blurb: "Guests touch still water and a lotus opens. Malayalam and English, a story in four seasons, the muhurtham and the sadhya.",
      tags: ["Hindu", "Kerala", "Malayalam"],
      one: "one",
      two: "two",
      date: "date",
      place: "place",
      tip: "Every line of this design is editable below, section by section.",
    },
    lotusPond
  ),
  D(
    {
      id: "new-year-moon",
      name: "New Year Moon",
      blurb: "A clock ticks to midnight and the new year begins with your wedding. Moonlit, bilingual and made for a celebration that runs late.",
      tags: ["Christian", "Kerala", "Evening"],
      one: "one",
      two: "two",
      date: "date",
      place: "place",
      tip: "Every line of this design is editable below, section by section.",
    },
    newYearMoon
  ),
  D(
    {
      id: "through-the-arch",
      name: "Through the Arch",
      blurb: "A bottle-green card with a scalloped arch cut out of it. Tap and you pass through to the backwaters, then fairy lights for the betrothal, a glowing plate of sweets for Madhuramvepp and the church by morning. Your scroll drives a little car from church to reception.",
      tags: ["Christian", "Kerala", "Elegant"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "weddingStart",
      place: "placeLine",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Each celebration has a look: night (fairy lights), dusk (the plate of sweets) or morning (the church). To hide the photos, the map or a dress hint, clear its title or first line.",
    },
    throughTheArch
  ),
  D(
    {
      id: "gilded-arch",
      name: "Gilded Arch",
      blurb: "A beige-gold card where cherubs carry a ribbon over your names, written in script between curling vines. Walk through the arch to the families, the church and a dress code whose kurta and kasavu saree draw themselves in.",
      tags: ["Christian", "Kerala", "Gold"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "weddingStart",
      place: "placeLine",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Each celebration has a look: night (fairy lights), dusk (a plate of sweets) or morning (the church). Clear the dress code's title to hide that section.",
    },
    gildedArch
  ),
  D(
    {
      id: "lake-palace",
      name: "Boat to the Palace",
      blurb: "Scrolling sails a garlanded wedding boat across the lake to a white palace while the sun sets, the lamps come on and fireworks begin. Six event cards, a route map and a photo gallery.",
      tags: ["Hindu", "North Indian", "Illustrated", "Destination"],
      one: "couple.one.first",
      two: "couple.two.first",
      date: "wedding.start",
      place: "town",
      music: "music",
      hide: COMMON_HIDE,
      tip: "The couple in the boat and in Meet the couple is painted art, so it stays the same for everyone. Put your own photos in the gallery.",
    },
    lakePalace
  ),
  D(
    {
      id: "glass-raised",
      name: "A Glass Raised",
      blurb: "A tap pops the champagne, gold stars rain down, and the story opens in sky blue: polaroids of the two of you, a rose-covered door that swings open onto the card, and your church in watercolour.",
      tags: ["Christian", "Church", "Kerala", "Illustrated"],
      one: "groom",
      two: "bride",
      date: "weddingAt",
      place: "hero.place",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "The walking-down-the-aisle picture on the first page can be swapped for a photo of the two of you, and so can the church. Your portraits appear twice: in the story and in Meet the couple.",
    },
    glassRaised
  ),
  D(
    {
      id: "mana-courtyard",
      name: "Into the Courtyard",
      blurb: "The carved gate of a Kerala mana opens at dusk and you walk into its sunlit courtyard. A nilavilakku is lit wick by wick, photographs hang from a jasmine garland, and lanterns come on for the reception.",
      tags: ["Hindu", "Kerala", "Temple wedding", "Cinematic"],
      one: "bride",
      two: "groom",
      date: "wedding.start",
      place: "wedding.venue",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Put your Malayalam words, or any other language, under Labels. To light a small lamp beside a parent you are remembering, turn on Remembered next to their name.",
    },
    manaCourtyard
  ),
  D(
    {
      id: "dove-and-lotus",
      name: "The Dove and the Lotus",
      blurb: "A white dove carries your invitation over a palace garden to Ganesh ji. Guests pull a tassel to unroll the date, watch the two of you walk seven pheras around the fire, then dance under chandeliers.",
      tags: ["Hindu", "Palace", "Rajasthan", "Illustrated"],
      one: "couple.bride",
      two: "couple.groom",
      date: "weddingStart",
      place: "venue.name",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "The first celebration plays the seven pheras and the second plays the dance. Any celebration you add shows a painting, or the photo you upload for it. Your vows are under Pheras.",
    },
    doveAndLotus
  ),
  D(
    {
      id: "sunset-soiree",
      name: "Sunset Soirée",
      blurb: "An engagement that runs like a photo booth. The curtain opens, three, two, one, and your photos develop in strips with paper moustaches and crowns, then the sky turns from sunset to starlight over the celebrations.",
      tags: ["Engagement", "Modern", "Photos", "Any faith"],
      one: "groom",
      two: "bride",
      date: "start",
      place: "town",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Give each booth two or three photos, with the faces near the middle. Under Pop out, the cut-out is the same photo with its background removed. Leave it empty and the photo springs forward on its own.",
    },
    sunsetSoiree
  ),
  D(
    {
      id: "song-and-city",
      name: "A Song and a City",
      blurb: "A love story told like an album. The sun sets over a painted Bengaluru, the metro crosses, the two of you ride through on a motorbike, and five chapters follow: a record, a first message, a pinboard that came true, and a race start that counts you in.",
      tags: ["Love story", "Two traditions", "Bengaluru", "Photos"],
      one: "bride",
      two: "groom",
      date: "start",
      place: "opening.city",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Tell it in your own words: each chapter is a title and a line or two. Clear a chapter's photos or message and it steps out of the page. The race start can be switched off.",
    },
    songAndCity
  ),
  D(
    {
      id: "two-threads",
      name: "Two Threads",
      blurb: "For two weddings on one day. Two threads leave the family home, sew their way down the page around each couple, and meet again at the church door.",
      tags: ["Double wedding", "Christian", "Kerala", "Embroidery"],
      one: "couples.first",
      two: "couples.second",
      date: "start",
      place: "place",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Made for brothers and sisters who marry on the same day. Write each couple as two names with an & between them; the rest of the page follows.",
    },
    twoThreads
  ),
  D(
    {
      id: "four-hearts",
      name: "Four Hearts, One Altar",
      blurb: "Another telling for two weddings on one day. Two doves leave home at dawn, each finds someone, and by full morning two pairs tie their ribbons over the church as the bells ring.",
      tags: ["Double wedding", "Christian", "Kerala", "Illustrated"],
      one: "couples.first",
      two: "couples.second",
      date: "start",
      place: "place",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Made for brothers and sisters who marry on the same day. Each chapter is three short lines, so keep them to a breath each.",
    },
    fourHearts
  ),
  D(
    {
      id: "church-bells",
      name: "Church Bells",
      blurb: "It opens on a painted church framed in bougainvillea. Scroll and you walk in through the doors, find the groom waiting at the altar, and hear the choir begin.",
      tags: ["Christian", "Kerala", "Storytelling", "Illustrated"],
      one: "bride",
      two: "groom",
      date: "start",
      place: "events[0].venue",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "The six captions follow the walk into the church, so keep their order. The church and the choir are paintings and stay as they are.",
    },
    churchBells
  ),
  D(
    {
      id: "temple-bell",
      name: "Ring the Bell",
      blurb: "A brass temple bell hangs between marigold strands. Guests ring it to open the invitation, then follow your celebrations day by day, each with its own painting in a gold oval frame.",
      tags: ["Hindu", "Kerala", "Temple wedding", "Two traditions"],
      one: "bride",
      two: "groom",
      date: "start",
      place: "venue.name",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "The timeline builds itself from your celebrations, so you only type each one once. Leave a celebration's picture empty and we pick a painting from its name.",
    },
    templeBell
  ),
  D(
    {
      id: "blue-envelope",
      name: "The Blue Envelope",
      blurb: "A pale blue envelope closed with gold wax. Guests break the seal, read on past your photographs, and a pair of blue doors under a flowering vine swings open on the invitation itself.",
      tags: ["Engagement", "Christian", "Kerala", "Watercolour"],
      one: "bride.name",
      two: "groom.name",
      date: "start",
      place: "events[0].venue",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Written for an engagement, and easy to turn into a wedding by changing the words. Leave a celebration's picture empty and we paint a church or a laid table from its name.",
    },
    blueEnvelope
  ),
  D(
    {
      id: "parents-story",
      name: "Appa & Amma’s Story",
      blurb: "Two weddings, told by the parents who arranged them. A lilac thread and a sage thread leave the family home, pass through each chapter and meet at the altar, where two pairs of doves tie one bow as the bells ring.",
      tags: ["Double wedding", "Christian", "Kerala", "Story"],
      one: "couples.first",
      two: "couples.second",
      date: "start",
      place: "place",
      endpoint: "rsvp.endpoint",
      music: "music",
      hide: ["timezone"],
      tip: "Write each couple as two names with an & between them. A chapter that names one couple takes that couple's colour and side by itself, and you can swap the painted church for a picture of yours.",
    },
    parentsStory
  ),
  D(
    {
      id: "thousand-lamps",
      name: "A Thousand Lamps",
      blurb: "A walk through a temple in 3D. Lanterns rise, a painted gopuram fills the sky, a kolam draws itself at the door, and at the end your guest lights one lamp that spreads across the whole courtyard.",
      tags: ["Tamil", "Hindu", "South Indian", "3D"],
      one: "couple.one",
      two: "couple.two",
      date: "date",
      place: "city",
      endpoint: "rsvp.endpoint",
      music: "music",
      song: { id: "sita-kalyana", title: "Sita Kalyana", by: "K.S. Harisankar", src: "/builder/music/sita-kalyana.mp3" },
      tip: "Your names, date and place update throughout. Two to six story photos hang in the courtyard, and upright ones (3:4) fit the brass frames best. Dress colours are written as colour codes with commas between them. The feast serves up to eleven dishes in the order you list them.",
    },
    thousandLamps
  ),
  D(
    {
      id: "wedding-drive",
      name: "The Wedding Drive",
      blurb: "Petals cover the windscreen. Your guest turns the key, the wipers clear the view, and they drive you down a painted Kerala road, over the backwater, past two little elephants holding your date and a goat that won't move until you honk.",
      tags: ["Kerala", "Playful", "Illustrated", "Any faith"],
      one: "couple.one",
      two: "couple.two",
      date: "date",
      place: "venue.place",
      endpoint: "rsvp.endpoint",
      music: "music",
      song: { id: "lanterns", title: "Lanterns", by: "Music box and strings", src: "/builder/music/lanterns.mp3" },
      hide: ["rsvp.whatsapp"],
      choices: {
        car: [
          { value: "convertible", label: "Convertible", image: "assets/car-turn.webp" },
          { value: "auto", label: "Auto-rickshaw", image: "assets/auto-turn.webp" },
        ],
      },
      tip: "Pick your car first: the dashboard, the horn and the drive all change with it. Each function gets its own road sign, and the road grows longer when you add more. Fill in the day on a sign only when that function is on a different date. The goat, the uncle, the aunties and the photographer each have a line under Roadside: make them sound like your own family, or leave one empty to keep them quiet.",
    },
    weddingDrive
  ),
];

export const findDesign = (id: string) => DESIGNS.find((d) => d.id === id);
export const designThumb = (id: string) => `/builder/designs/_thumbs/${id}.jpg`;
export const designBase = (id: string) => `/builder/designs/${id}/`;
