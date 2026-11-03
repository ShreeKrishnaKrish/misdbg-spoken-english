/**
 * Built-in spoken-English sentence bank, graded by CBSE class level.
 *
 * This is the default source for the "Suggest" button: it needs no API key, no internet and
 * costs nothing, so the feature works for every school straight away. Sentences are written for
 * speaking aloud (pronunciation, fluency, natural rhythm) in an Indian school context, and get
 * longer and grammatically richer as the class goes up.
 */

export type Theme = 'school' | 'home' | 'friends' | 'festivals' | 'nature' | 'self'
export const THEMES: { value: Theme; label: string }[] = [
  { value: 'school', label: 'School life' },
  { value: 'home', label: 'Home and family' },
  { value: 'friends', label: 'Friends and play' },
  { value: 'festivals', label: 'Festivals and culture' },
  { value: 'nature', label: 'Nature and environment' },
  { value: 'self', label: 'About myself' },
]

type Bank = Record<string, Partial<Record<Theme, string[]>>>

// Nursery–UKG: 3–7 words, present tense, very common words.
// Classes 1–5: everyday tenses, connectors, opinions.
// Classes 6–10: continuous/perfect tenses, conditionals, passive, reported speech, argument.
const BANK: Bank = {
  Nursery: {
    school: ['Good morning, teacher.', 'I like my school.', 'This is my bag.', 'I can sit quietly.', 'My teacher is kind.', 'I wash my hands.'],
    home: ['I love my mother.', 'My father is tall.', 'I drink milk daily.', 'This is my home.', 'I sleep at night.'],
    friends: ['He is my friend.', 'We play together.', 'I share my toys.', 'Let us play now.'],
    festivals: ['I like sweets.', 'We light diyas.', 'Happy Holi to you.', 'I wear new clothes.'],
    nature: ['The sun is hot.', 'I see a bird.', 'The tree is green.', 'I like rain.'],
    self: ['My name is Riya.', 'I am five years old.', 'I am a good boy.', 'I like red colour.'],
  },
  LKG: {
    school: ['I come to school daily.', 'My teacher tells us stories.', 'I can count to ten.', 'We sing in the assembly.', 'I keep my desk clean.'],
    home: ['My mother cooks tasty food.', 'I help my grandmother.', 'We eat dinner together.', 'My home is very neat.'],
    friends: ['My friend gives me pencils.', 'We run in the ground.', 'I play with my sister.', 'We all share our tiffin.'],
    festivals: ['We eat sweets on Diwali.', 'I like colourful rangoli.', 'My family visits the temple.'],
    nature: ['Birds fly in the sky.', 'I water the small plant.', 'The cow gives us milk.', 'Flowers smell very nice.'],
    self: ['I am four years old.', 'I like to draw pictures.', 'My favourite fruit is mango.'],
  },
  UKG: {
    school: ['I reach my school on time.', 'Our class is very clean.', 'I can write my full name.', 'The teacher praises good work.', 'We stand for the national anthem.'],
    home: ['My mother wakes me up early.', 'I keep my books in the shelf.', 'We watch television after dinner.', 'My father goes to work daily.'],
    friends: ['My best friend sits beside me.', 'We play hide and seek.', 'I say sorry when I am wrong.', 'Sharing makes everyone happy.'],
    festivals: ['We celebrate Holi with colours.', 'My mother makes sweets for Diwali.', 'We fly kites in January.'],
    nature: ['Plants need water and sunlight.', 'I never throw rubbish on the road.', 'The rain makes the fields green.'],
    self: ['I want to become a teacher.', 'My favourite game is cricket.', 'I brush my teeth every morning.'],
  },
  'Class 1': {
    school: ['I carry my books in my school bag.', 'Our teacher writes on the blackboard.', 'I raise my hand before speaking.', 'We line up before the assembly starts.', 'I finish my homework before playing.'],
    home: ['My mother gives me breakfast every morning.', 'I help my father wash the scooter.', 'We sit together and eat our dinner.', 'I switch off the light before sleeping.'],
    friends: ['My friend and I share our tiffin.', 'We play in the ground after school.', 'I help my friend when he falls.'],
    festivals: ['On Diwali we clean our whole house.', 'My grandmother tells us festival stories.', 'We wear new clothes on Eid.'],
    nature: ['The sun rises in the east.', 'I water the plants in our garden.', 'Birds build their nests in trees.'],
    self: ['My name is Aarav and I am six.', 'I like reading picture books.', 'I can ride a bicycle now.'],
  },
  'Class 2': {
    school: ['Yesterday our teacher taught us a new poem.', 'I keep my classroom neat and tidy.', 'We played kho-kho during the games period.', 'I showed my notebook to the teacher.'],
    home: ['My mother cooked rice and dal for lunch.', 'I helped my sister with her drawing.', 'We went to the market on Sunday.', 'My father repaired the broken chair.'],
    friends: ['My friends and I played cricket in the park.', 'I lent my eraser to my classmate.', 'We laughed a lot during the break.'],
    festivals: ['Last Diwali we lit many colourful diyas.', 'We ate delicious sweets at my uncle\u2019s house.', 'Everyone danced during the festival evening.'],
    nature: ['It rained heavily in our village last night.', 'I saw a peacock near our field.', 'Trees give us fresh air and shade.'],
    self: ['I like mangoes more than any other fruit.', 'Last Sunday I visited my grandparents.', 'I want to learn swimming this summer.'],
  },
  'Class 3': {
    school: ['Could you please explain this question again, teacher?', 'I take part in the school quiz competition.', 'Our class monitor keeps the register carefully.', 'I felt happy when I got full marks.'],
    home: ['My mother is the best cook in our family.', 'I keep my room clean without being told.', 'We celebrated my brother\u2019s birthday at home.', 'May I please have a glass of water?'],
    friends: ['My friend is kind because he always helps others.', 'We decided to play football after school.', 'I apologised to my friend for my mistake.'],
    festivals: ['During Chhath my family visits the river bank.', 'We decorate our house with lights and flowers.', 'My favourite festival is Diwali because of the lights.'],
    nature: ['We should not waste water while brushing.', 'The garden looks beautiful after the rain.', 'I planted a small tulsi plant at home.'],
    self: ['I am good at mathematics but I find spelling hard.', 'I would like to visit the hills one day.', 'My favourite subject is science.'],
  },
  'Class 4': {
    school: ['I enjoy science class because we do simple experiments.', 'Our teacher explained the lesson again because we were confused.', 'I want to join the school cricket team this year.', 'We should respect our teachers and our classmates.'],
    home: ['I help my mother in the kitchen on holidays.', 'My father tells me stories about his childhood village.', 'We saved money and bought a new fan for summer.'],
    friends: ['A good friend tells the truth even when it is difficult.', 'We practised together and won the match.', 'I felt sad because my best friend shifted to another city.'],
    festivals: ['During festivals our whole family gathers and shares food.', 'I like Holi because everyone plays with colours happily.', 'We should celebrate festivals without wasting water.'],
    nature: ['Cutting trees harms birds because they lose their homes.', 'We use cloth bags instead of plastic bags now.', 'The river near our town becomes full during the monsoon.'],
    self: ['I want to become a doctor because I want to help people.', 'I am learning to speak English more confidently.', 'My biggest wish is to travel by train to Delhi.'],
  },
  'Class 5': {
    school: ['Next month our school will organise an annual sports day.', 'If I study regularly, I will score better marks.', 'I think group projects are more interesting than written homework.', 'Our library has more storybooks than last year.'],
    home: ['I will help my parents more during the holidays.', 'My grandmother is wiser than anyone I know.', 'We are planning to visit our relatives next Sunday.'],
    friends: ['A true friend supports you when things go wrong.', 'We will practise every evening so that we win the tournament.', 'My friend is better at drawing, but I am better at singing.'],
    festivals: ['Festivals are important because they bring families together.', 'Next Diwali we will use fewer crackers to reduce pollution.', 'I enjoy Chhath Puja more than any other festival.'],
    nature: ['If everyone plants one tree, our town will be greener.', 'Summers are becoming hotter than they were before.', 'We should switch off fans and lights when we leave the room.'],
    self: ['In five years I would like to be in high school.', 'I am more confident in English now than last year.', 'My ambition is to become an engineer like my uncle.'],
  },
  'Class 6': {
    school: ['I have been practising English conversation every morning before school.', 'Our teacher is explaining how plants prepare their own food.', 'I have already completed my project on the solar system.', 'Students are preparing for the annual function these days.'],
    home: ['My family has been living in Darbhanga for many years.', 'My mother is teaching me how to make simple dishes.', 'We have recently bought a new set of books for my sister.'],
    friends: ['We have been friends since the first day of school.', 'My friends are helping me improve my pronunciation.', 'I have learnt that honesty is the base of friendship.'],
    festivals: ['People are decorating the streets for the coming festival.', 'I have never seen such a grand celebration before.', 'Our neighbours have been preparing sweets since morning.'],
    nature: ['The weather has been unusually hot this summer.', 'Farmers are waiting for the monsoon rains to arrive.', 'We have planted twenty saplings in our school garden.'],
    self: ['I have been learning to speak without feeling nervous.', 'I am trying to read one English newspaper article daily.', 'I have improved a lot since I started practising aloud.'],
  },
  'Class 7': {
    school: ['If I had revised earlier, I would have performed better in the test.', 'In my opinion, practical learning is more effective than memorising.', 'I believe every student should get a chance to speak in class.', 'Our school should organise more debates because they build confidence.'],
    home: ['If my parents allow me, I will join an evening coaching class.', 'I think children should be given some household responsibilities.', 'My family believes that education is more valuable than wealth.'],
    friends: ['If a friend makes a mistake, we should correct them politely.', 'I feel that true friendship is tested during difficult times.', 'We would have won the match if we had practised more.'],
    festivals: ['I believe festivals should be celebrated without harming the environment.', 'If everyone avoided crackers, the air would be much cleaner.', 'Our traditions teach us to share happiness with the needy.'],
    nature: ['If we do not save water today, future generations will suffer.', 'I strongly feel that plastic should be banned in our town.', 'Climate change is affecting farmers more than anyone else.'],
    self: ['If I get the opportunity, I would like to study in a big city.', 'I think my greatest strength is that I never give up easily.', 'I would describe myself as curious and hard-working.'],
  },
  'Class 8': {
    school: ['The annual examination results will be announced by the school next week.', 'Our classrooms are being renovated during the winter vacation.', 'Discipline is considered the foundation of a good education system.', 'Many activities were organised by the students during science week.'],
    home: ['Important decisions in our family are taken after discussing with everyone.', 'The old house was built by my great-grandfather many years ago.', 'Household work should be shared equally by every family member.'],
    friends: ['Trust, once broken, is very difficult to rebuild in any friendship.', 'We were encouraged by our seniors to participate in the competition.', 'A person is often judged by the company that he keeps.'],
    festivals: ['Festivals are celebrated across India with great enthusiasm and devotion.', 'Traditional sweets are prepared at home rather than bought from shops.', 'Our cultural heritage must be preserved by the younger generation.'],
    nature: ['Thousands of trees are cut down every year for construction.', 'Rainwater harvesting should be made compulsory in every new building.', 'The river has been polluted by waste from nearby factories.'],
    self: ['I am often told that I explain things clearly to others.', 'My interest in science was developed by a very dedicated teacher.', 'I have been encouraged to take part in public speaking.'],
  },
  'Class 9': {
    school: ['My teacher said that consistent revision matters far more than last-minute preparation.', 'I would argue that examinations alone cannot measure a student\u2019s true ability.', 'The principal announced that the inter-school competition would be held in December.', 'Although the syllabus is demanding, I believe a proper timetable makes it manageable.'],
    home: ['My father often says that patience is the most valuable quality a person can have.', 'While my family supports my choices, they also expect me to be responsible.', 'I told my parents that I wanted to pursue science after class ten.'],
    friends: ['My friend explained that he had been unwell, which is why he missed school.', 'Genuine friendship, in my view, is based on mutual respect rather than convenience.', 'Even though we disagree sometimes, we always resolve our differences calmly.'],
    festivals: ['It is often said that festivals reflect the cultural diversity of our country.', 'While celebrations bring joy, we must ensure they do not harm the environment.', 'My grandmother told us that these traditions have been followed for generations.'],
    nature: ['Scientists have warned that rising temperatures will severely affect agriculture.', 'Unless immediate steps are taken, our groundwater levels will continue to fall.', 'I would suggest that every school should maintain its own kitchen garden.'],
    self: ['If I were asked to describe myself, I would say I am persistent and curious.', 'I have realised that confidence grows only through consistent practice.', 'My long-term goal is to contribute something meaningful to my community.'],
  },
  'Class 10': {
    school: ['Having prepared thoroughly throughout the year, I feel reasonably confident about the board examinations.', 'I firmly believe that education should develop critical thinking rather than mere memorisation.', 'The teacher remarked that our batch had shown remarkable improvement in English speaking.', 'While competition motivates students, excessive pressure can seriously affect their mental well-being.'],
    home: ['My parents have always encouraged me to make my own decisions responsibly.', 'Growing up in a joint family taught me the importance of patience and compromise.', 'I explained to my family that I intend to take up commerce after the boards.'],
    friends: ['The friends we choose during our school years often shape the adults we become.', 'Despite our different interests, we have supported each other through every difficulty.', 'I would rather have two honest friends than twenty casual acquaintances.'],
    festivals: ['Our festivals, which have been celebrated for centuries, continue to unite communities across differences.', 'Though traditions must be respected, they should also evolve with changing social values.', 'The economic importance of festivals for small traders is frequently overlooked.'],
    nature: ['Environmental degradation, if left unchecked, will have irreversible consequences for the coming generations.', 'I would argue that individual habits matter as much as government policies in conservation.', 'Bihar faces severe flooding every year, which displaces thousands of families.'],
    self: ['Looking back, I realise that my fear of speaking English held me back for years.', 'I consider adaptability to be the most important skill for the world we are entering.', 'My ambition is to study further and return to serve my own district.'],
  },
}

const SHUFFLE = <T,>(a: T[]) => a.map(v => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map(([, v]) => v)

/**
 * Picks sentences for a class, optionally from one theme, avoiding anything already in use.
 * Falls back to other themes (and then other sentences of the same class) if one theme runs out.
 */
export function pickSentences(className: string, count: number, theme?: Theme, exclude: string[] = []): string[] {
  const forClass = BANK[className]
  if (!forClass) return []
  const used = new Set(exclude.map(s => s.trim().toLowerCase()))
  const pool = (list?: string[]) => SHUFFLE((list ?? []).filter(s => !used.has(s.trim().toLowerCase())))
  const preferred = theme ? pool(forClass[theme]) : []
  const rest = SHUFFLE(Object.entries(forClass).filter(([t]) => t !== theme).flatMap(([, list]) => pool(list)))
  return [...preferred, ...rest].slice(0, Math.min(Math.max(count, 1), 10))
}

export const bankClasses = () => Object.keys(BANK)
