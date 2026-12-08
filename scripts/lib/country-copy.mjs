// The words on the country pages, in English and Spanish. scripts/build-pages.mjs adds them to the page's own
// translations (assets/js/i18n.*.js), so a page can also use any word the main page has, such as the names of the
// eight areas. Plain words and short sentences, and the plain hyphen is the only dash, as in the rest of the site.
//
// {country} is the country's name as a sentence uses it ("the Netherlands", "el Reino Unido", see IN_TEXT below), and
// {name} is the name on its own, for titles and labels. {pop} is everyone alive ("8.3 billion"; in Spanish "8,3 mil millones de", so the
// Spanish strings put "personas" right after it). {place} is a whole phrase such as "in the top 32%" or
// "ahead of 35% of people alive": the build picks it by the site's rule (docs/design.md, PRODUCT.md).
export const COPY = {
  en: {
    // what a search result shows: the build takes the first title that fits in 60 characters, and the first
    // description that fits in 160
    'cp.title.1': '{name} vs the world: income, health and passport',
    'cp.title.2': '{name} vs the world: income and more',
    'cp.title.3': '{name} vs the world',
    'cp.desc.1': 'In {country}, half the people live on less than {median} a day. The world median is {wmedian}. A typical person is {place}.',
    'cp.desc.2': 'In {country}, half the people live on less than {median} a day, against {wmedian} for the world. A typical person is {place}.',
    'cp.desc.3': 'In {country}, half the people live on less than {median} a day. The world median is {wmedian}.',
    'cp.crumb': 'Countries',

    // the opening
    'cp.h.title': 'How {country} compares with the world',
    'cp.h.who': 'A typical person in {country}',
    'cp.h.of': 'of the {pop} people alive',
    'cp.h.crowd': 'A crowd of 100 people, from the one with the least going for them to the one with the most. The ring marks a typical person in {country}, who is ahead of {n} of them.',
    'cp.h.l1': 'The number counts eight areas of life, such as income, health care and the passport.',
    'cp.h.l2': 'By income alone, they are {place}.',
    'cp.h.l3': 'Their best area is {best}, and their worst is {worst}.',
    'cp.h.picked': '{country} is already picked. It takes about five minutes, and your answers stay in your browser.',

    // the frames: "top" for the upper half, "ahead of" for the lower half
    'cp.place.top': 'in the top {pct}%',
    'cp.place.ahead': 'ahead of {pct}% of people alive',
    'cp.line.top': 'in the world\'s top {pct}%',
    'cp.line.ahead': 'ahead of {pct}% of people alive',

    // the eight areas in a sentence ("their best area is the passport")
    'cp.best.income': 'income', 'cp.best.wealth': 'wealth', 'cp.best.mobility': 'the passport', 'cp.best.health': 'health care',
    'cp.best.education': 'schooling', 'cp.best.basics': 'the basics at home', 'cp.best.safety': 'the safety net', 'cp.best.stability': 'stability',

    // money
    'cp.m.title': 'How incomes in {country} compare',
    'cp.m.lead': 'Line up all {pop} people alive from the lowest income to the highest. Cut the line into 100 equal groups. Each bar shows the share of people in {country} who fall in that group.',
    'cp.m.even': 'If people in {country} were spread like the world, every bar would reach the dashed line.',
    'cp.m.low': 'Lowest incomes', 'cp.m.high': 'Highest incomes',
    'cp.m.wmed': 'World median', 'cp.m.cmed': '{name} median',
    'cp.m.alt': 'Bar chart of everyone alive in 100 groups, from the lowest income to the highest. Most people in {country} fall between group {from} and group {to}.',
    'cp.m.median': 'Half the people in {country} live on less than {median} a day. The world median is {wmedian}.',
    'cp.m.p10': 'The poorest tenth live on less than {p10} a day. At that income, a person is {place}.',
    'cp.m.p90': 'The richest tenth live on more than {p90} a day. At that income, a person is {place}.',
    'cp.m.rich': '{share} of people in {country} are in the world\'s richest tenth, who live on more than {wp90} a day.',
    'cp.m.poor': '{share} live on less than {line} a day, the line for extreme poverty. Worldwide, {wshare} do.',
    'cp.m.poor.none': 'Almost no one lives on less than {line} a day, the line for extreme poverty. Worldwide, {wshare} do.',
    'cp.m.note': 'Income per person per day, in 2021 dollars adjusted for what money buys in each country. Some countries measure spending instead of income. World Bank, estimate for 2026.',
    'cp.m.urban': 'For {country}, the survey covers cities only.',
    'cp.m.syn': 'There is no survey for {country}, so this curve is a rough estimate from national income.',
    'cp.m.table': 'See the numbers',
    'cp.m.t.group': 'Tenth of the world, by income', 'cp.m.t.range': 'Income a day', 'cp.m.t.share': 'People in {country}',
    'cp.m.t.1': 'Poorest tenth', 'cp.m.t.2': 'Second tenth', 'cp.m.t.3': 'Third tenth', 'cp.m.t.4': 'Fourth tenth', 'cp.m.t.5': 'Fifth tenth',
    'cp.m.t.6': 'Sixth tenth', 'cp.m.t.7': 'Seventh tenth', 'cp.m.t.8': 'Eighth tenth', 'cp.m.t.9': 'Ninth tenth', 'cp.m.t.10': 'Richest tenth',
    'cp.m.t.under': 'Under {x}', 'cp.m.t.over': 'Over {x}', 'cp.m.t.between': '{a} to {b}',
    'cp.lt': 'less than {x}',
    'cp.m.pct': '{x}%',
    'cp.m.bar': 'Group {k} of 100, {range} a day: {share} of people in {country}',

    // the eight areas
    'cp.a.title': 'Eight areas of life',
    'cp.a.lead': 'The site ranks everyone alive in the same eight areas. Each bar shows where a typical person in {country} stands. Typical means the average over everyone who lives there.',
    'cp.a.income.times': 'The median income is {x} times the world median.',
    'cp.a.income.share': 'The median income is {x}% of the world median.',
    'cp.a.wealth': 'The median adult owns about {wm}: home and savings, minus debts. The world median is about {wwm}.',
    'cp.a.wealth.ubs': 'UBS, end of 2025.',
    'cp.a.wealth.ubs2022': 'UBS, end of 2022.',
    'cp.a.wealth.est': 'UBS does not cover {country}, so this is an estimate from income.',
    'cp.a.mobility': 'The passport opens {n} of {of} places without a visa. It ranks {rank} of 199.',
    'cp.a.mobility.live_one': 'Through {blocs}, people can also live and work without a permit in 1 other country.',
    'cp.a.mobility.live_other': 'Through {blocs}, people can also live and work without a permit in {n} other countries.',
    'cp.a.mobility.limited_one': '{blocs} gives a route to live in 1 more country, with limits.',
    'cp.a.mobility.limited_other': '{blocs} gives a route to live in {n} more countries, with limits.',
    'cp.a.health': 'Essential health services score {uhc} of 100 (WHO). Life expectancy is {life} years, against {wlife} for the world.',
    'cp.a.health.nolife': 'Essential health services score {uhc} of 100 (WHO).',
    'cp.a.education': 'Adults have {mys} years of school on average.',
    'cp.a.education.att': '{sec}% of adults finished secondary school.',
    'cp.a.education.lit': '{x}% of adults can read and write.',
    'cp.a.basics.elec': '{x}% have electricity', 'cp.a.basics.water': '{x}% have safe water at home', 'cp.a.basics.net': '{x}% use the internet',
    'cp.a.basics.food': '{x}% have enough food',
    'cp.a.safety': '{x}% say they could find money for an emergency within 30 days.',
    'cp.a.stability': 'The World Bank gives {country} {x} of 100 for stability, rule of law and voice.',
    'cp.a.est': 'Few direct figures exist for {country}, so this area leans on similar countries.',

    // countries close by income
    'cp.n.title': 'Countries with a similar median income',
    'cp.n.lead': '{country} ranks {rank} of {count} countries by median income.',
    'cp.n.t.rank': 'Rank', 'cp.n.t.country': 'Country', 'cp.n.t.median': 'Median income a day',
    'cp.n.all': 'See all {n} countries',

    // the list of every country
    'ci.title': 'How {n} countries compare with the world',
    'ci.desc': 'The median income and the place of a typical person among {pop} people, for {n} countries. Each has a page with eight areas of life and sources.',
    'ci.h1': 'How each country compares',
    'ci.lead': 'Each page shows where a typical person in that country stands among the {pop} people alive, area by area, with the figures and where they come from.',
    'ci.t.country': 'Country', 'ci.t.median': 'Median income a day', 'ci.t.place': 'A typical person',
    'ci.note': 'Half the people in a country live on less than its median income. The figures are World Bank estimates for 2026, in 2021 dollars adjusted for what money buys in each country. A typical person\'s place counts all eight areas.',

    // sources
    'cp.s.title': 'Where these numbers come from',
    'cp.s.lead': 'Every figure on this page comes from these public sources.',
    'cp.s.method': 'Read the full method',

    // the end
    'cp.e.title': 'Where do you stand?',
    'cp.e.body': 'Your place depends on your country, but also on your income, your home, your school and your passports. Answer a few questions and see where you stand among {pop} people.',
  },

  es: {
    'cp.title.1': '{name} frente al mundo: ingresos, salud y pasaporte',
    'cp.title.2': '{name} frente al mundo: ingresos y más',
    'cp.title.3': '{name} frente al mundo',
    'cp.desc.1': 'En {country}, la mitad de la gente vive con menos de {median} al día. La mediana mundial es {wmedian}. Una persona típica está {place}.',
    'cp.desc.2': 'En {country}, la mitad vive con menos de {median} al día, frente a {wmedian} en el mundo. Una persona típica está {place}.',
    'cp.desc.3': 'En {country}, la mitad de la gente vive con menos de {median} al día. La mediana mundial es {wmedian}.',
    'cp.crumb': 'Países',

    'cp.h.title': 'Cómo se compara {country} con el mundo',
    'cp.h.title.pl': 'Cómo se comparan {country} con el mundo',
    'cp.h.who': 'Una persona típica de {country}',
    'cp.h.of': 'de los {pop} personas que viven hoy',
    'cp.h.crowd': 'Una multitud de 100 personas, de la que tiene menos a su favor a la que tiene más. El anillo marca a una persona típica de {country}, que está por delante de {n} de ellas.',
    'cp.h.l1': 'El número suma ocho áreas de la vida, como los ingresos, la salud y el pasaporte.',
    'cp.h.l2': 'Solo por ingresos, está {place}.',
    'cp.h.l3': 'Donde mejor le va es en {best}, y donde peor, en {worst}.',
    'cp.h.picked': 'El país ya está elegido: {country}. Toma unos cinco minutos, y tus respuestas no salen de tu navegador.',

    'cp.place.top': 'en el top {pct}%',
    'cp.place.ahead': 'por delante del {pct}% de las personas',
    'cp.line.top': 'en el top {pct}% del mundo',
    'cp.line.ahead': 'por delante del {pct}% del mundo',

    'cp.best.income': 'los ingresos', 'cp.best.wealth': 'el patrimonio', 'cp.best.mobility': 'el pasaporte', 'cp.best.health': 'la salud',
    'cp.best.education': 'la educación', 'cp.best.basics': 'los servicios básicos', 'cp.best.safety': 'la red de seguridad', 'cp.best.stability': 'la estabilidad',

    'cp.m.title': 'Cómo se comparan los ingresos en {country}',
    'cp.m.lead': 'Pon en fila a los {pop} personas que viven hoy, del ingreso más bajo al más alto. Corta la fila en 100 grupos iguales. Cada barra muestra qué parte de la gente en {country} cae en ese grupo.',
    'cp.m.even': 'Si la gente de {country} estuviera repartida como la del mundo, todas las barras llegarían a la línea punteada.',
    'cp.m.low': 'Ingresos más bajos', 'cp.m.high': 'Ingresos más altos',
    'cp.m.wmed': 'Mediana mundial', 'cp.m.cmed': 'Mediana de {country}',
    'cp.m.alt': 'Gráfico de barras con todas las personas del mundo en 100 grupos, del ingreso más bajo al más alto. Casi toda la gente de {country} cae entre el grupo {from} y el grupo {to}.',
    'cp.m.median': 'La mitad de la gente en {country} vive con menos de {median} al día. La mediana mundial es {wmedian}.',
    'cp.m.p10': 'El décimo más pobre vive con menos de {p10} al día. Con ese ingreso, una persona está {place}.',
    'cp.m.p90': 'El décimo más rico vive con más de {p90} al día. Con ese ingreso, una persona está {place}.',
    'cp.m.rich': 'El {share} de la gente en {country} está en el décimo más rico del mundo, que vive con más de {wp90} al día.',
    'cp.m.poor': 'El {share} vive con menos de {line} al día, la línea de pobreza extrema. En el mundo, el {wshare}.',
    'cp.m.poor.none': 'Casi nadie vive con menos de {line} al día, la línea de pobreza extrema. En el mundo, el {wshare}.',
    'cp.m.note': 'Ingreso por persona por día, en dólares de 2021 ajustados por lo que compra el dinero en cada país. Algunos países miden el gasto en lugar del ingreso. Banco Mundial, estimación para 2026.',
    'cp.m.urban': 'Para {country}, la encuesta cubre solo las ciudades.',
    'cp.m.syn': 'No hay encuesta para {country}, así que esta curva es una estimación aproximada a partir del ingreso nacional.',
    'cp.m.table': 'Ver los números',
    'cp.m.t.group': 'Décimo del mundo, por ingreso', 'cp.m.t.range': 'Ingreso al día', 'cp.m.t.share': 'Gente de {country}',
    'cp.m.t.1': 'Décimo más pobre', 'cp.m.t.2': 'Segundo décimo', 'cp.m.t.3': 'Tercer décimo', 'cp.m.t.4': 'Cuarto décimo', 'cp.m.t.5': 'Quinto décimo',
    'cp.m.t.6': 'Sexto décimo', 'cp.m.t.7': 'Séptimo décimo', 'cp.m.t.8': 'Octavo décimo', 'cp.m.t.9': 'Noveno décimo', 'cp.m.t.10': 'Décimo más rico',
    'cp.m.t.under': 'Menos de {x}', 'cp.m.t.over': 'Más de {x}', 'cp.m.t.between': 'De {a} a {b}',
    'cp.lt': 'menos del {x}',
    'cp.m.pct': 'el {x}%',
    'cp.m.bar': 'Grupo {k} de 100, {range} al día: {share} de la gente de {country}',

    'cp.a.title': 'Ocho áreas de la vida',
    'cp.a.lead': 'El sitio ubica a todas las personas del mundo en las mismas ocho áreas. Cada barra muestra dónde está una persona típica de {country}. Típica quiere decir el promedio de todos los que viven allí.',
    'cp.a.income.times': 'El ingreso mediano es {x} veces la mediana mundial.',
    'cp.a.income.share': 'El ingreso mediano es el {x}% de la mediana mundial.',
    'cp.a.wealth': 'La riqueza mediana por adulto es de unos {wm}: casa y ahorros, menos deudas. En el mundo es de unos {wwm}.',
    'cp.a.wealth.ubs': 'UBS, fines de 2025.',
    'cp.a.wealth.ubs2022': 'UBS, fines de 2022.',
    'cp.a.wealth.est': 'UBS no cubre {country}, así que es una estimación a partir del ingreso.',
    'cp.a.mobility': 'El pasaporte abre {n} de {of} lugares sin visa. Queda en el puesto {rank} de 199.',
    'cp.a.mobility.live_one': 'Gracias a {blocs}, también se puede vivir y trabajar sin permiso en 1 país más.',
    'cp.a.mobility.live_other': 'Gracias a {blocs}, también se puede vivir y trabajar sin permiso en {n} países más.',
    'cp.a.mobility.limited_one': '{blocs} da una vía para vivir en 1 país más, con límites.',
    'cp.a.mobility.limited_other': '{blocs} da una vía para vivir en {n} países más, con límites.',
    'cp.a.health': 'Los servicios esenciales de salud tienen {uhc} de 100 puntos (OMS). La esperanza de vida es de {life} años, y en el mundo, de {wlife}.',
    'cp.a.health.nolife': 'Los servicios esenciales de salud tienen {uhc} de 100 puntos (OMS).',
    'cp.a.education': 'Los adultos tienen en promedio {mys} años de escuela.',
    'cp.a.education.att': 'El {sec}% de los adultos terminó la secundaria.',
    'cp.a.education.lit': 'El {x}% de los adultos sabe leer y escribir.',
    'cp.a.basics.elec': 'el {x}% tiene electricidad', 'cp.a.basics.water': 'el {x}% tiene agua segura en casa', 'cp.a.basics.net': 'el {x}% usa internet',
    'cp.a.basics.food': 'el {x}% tiene comida suficiente',
    'cp.a.safety': 'El {x}% dice que podría conseguir dinero para una emergencia en 30 días.',
    'cp.a.stability': 'El Banco Mundial da a {country} {x} de 100 puntos en estabilidad, estado de derecho y voz.',
    'cp.a.est': 'Hay pocos datos directos de {country}, así que esta área se apoya en países parecidos.',

    'cp.n.title': 'Países con un ingreso mediano parecido',
    'cp.n.lead': '{country} queda en el puesto {rank} de {count} países por ingreso mediano.',
    'cp.n.lead.pl': '{country} quedan en el puesto {rank} de {count} países por ingreso mediano.',
    'cp.n.t.rank': 'Puesto', 'cp.n.t.country': 'País', 'cp.n.t.median': 'Ingreso mediano al día',
    'cp.n.all': 'Ver los {n} países',

    'ci.title': 'Cómo se comparan {n} países con el mundo',
    'ci.desc': 'El ingreso mediano y el lugar de una persona típica entre {pop} personas, en {n} países. Cada uno tiene una página con ocho áreas y sus fuentes.',
    'ci.h1': 'Cómo se compara cada país',
    'ci.lead': 'Cada página muestra dónde está una persona típica de ese país entre los {pop} personas que viven hoy, área por área, con los números y de dónde salen.',
    'ci.t.country': 'País', 'ci.t.median': 'Ingreso mediano al día', 'ci.t.place': 'Una persona típica',
    'ci.note': 'La mitad de la gente de un país vive con menos que su ingreso mediano. Los números son estimaciones del Banco Mundial para 2026, en dólares de 2021 ajustados por lo que compra el dinero en cada país. El lugar de una persona típica suma las ocho áreas.',

    'cp.s.title': 'De dónde salen estos números',
    'cp.s.lead': 'Cada número de esta página sale de estas fuentes públicas.',
    'cp.s.method': 'Lee el método completo',

    'cp.e.title': '¿Y tú dónde estás?',
    'cp.e.body': 'Tu lugar depende de tu país, pero también de tus ingresos, tu casa, tu escuela y tus pasaportes. Responde unas preguntas y mira dónde estás entre {pop} personas.',
  },
};

// The name inside a sentence, where it is not the name on its own. English puts "the" before some names. Spanish
// puts an article before some (the build joins "de el" into "del"), and a name with "los" or "las" takes a plural
// verb, from the sentence with ".pl" where one exists. In Spanish, the short name of DR Congo, "Congo (Rep. Dem.)",
// is for lists; a sentence uses the full one.
export const IN_TEXT = {
  en: {
    USA: 'the United States', GBR: 'the United Kingdom', NLD: 'the Netherlands', PHL: 'the Philippines',
    ARE: 'the United Arab Emirates', BHS: 'the Bahamas', GMB: 'the Gambia', CAF: 'the Central African Republic',
    DOM: 'the Dominican Republic', MHL: 'the Marshall Islands', SLB: 'the Solomon Islands', MDV: 'the Maldives',
  },
  es: {
    GBR: 'el Reino Unido', NLD: 'los Países Bajos', ARE: 'los Emiratos Árabes Unidos', DOM: 'la República Dominicana',
    CAF: 'la República Centroafricana', COD: 'la República Democrática del Congo', COG: 'el Congo', BHS: 'las Bahamas',
    MHL: 'las Islas Marshall', SLB: 'las Islas Salomón', VAT: 'la Ciudad del Vaticano',
  },
};

// Short names for the treaties that let people live and work abroad (data/curated/blocs.json), as they read inside a
// sentence. The Spanish ones carry their article.
export const BLOCS = {
  // the EU, the EEA and Switzerland: a name with no "and" inside, as a sentence can join it with another
  'eu-eea-ch': { en: 'free movement in Europe', es: 'la libre circulación en Europa' },
  'mercosur-residence': { en: 'the Mercosur Residence Agreement', es: 'el Acuerdo de Residencia del Mercosur' },
  nordic: { en: 'the Nordic common labour market', es: 'el mercado laboral común nórdico' },
  'cta-uk-ie': { en: 'the Common Travel Area', es: 'la Zona Común de Viaje' },
  'trans-tasman': { en: 'the Trans-Tasman Travel Arrangement', es: 'el Acuerdo de Viajes Trans-Tasmán' },
  'nz-realm': { en: 'New Zealand citizenship', es: 'la ciudadanía de Nueva Zelanda' },
  gcc: { en: 'the Gulf Cooperation Council', es: 'el Consejo de Cooperación del Golfo' },
  ecowas: { en: 'ECOWAS', es: 'la CEDEAO' },
  'caricom-csme': { en: 'the CARICOM single market', es: 'el mercado único de la CARICOM' },
  'caricom-full-2025': { en: 'CARICOM free movement', es: 'la libre circulación de la CARICOM' },
  eac: { en: 'the East African Community', es: 'la Comunidad de África Oriental' },
  eaeu: { en: 'the Eurasian Economic Union', es: 'la Unión Económica Euroasiática' },
  'cofa-us': { en: 'the Compacts of Free Association with the US', es: 'los pactos de libre asociación con Estados Unidos' },
  'india-nepal': { en: 'the 1950 treaty between India and Nepal', es: 'el tratado de 1950 entre India y Nepal' },
};
