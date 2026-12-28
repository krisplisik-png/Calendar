import { DateTime } from 'luxon';
import type { Group, Lesson, ParentReportStats, ReportQuestionKey, ReportRating, ReportSkillAssessments, ReportTemplateId, Student, SuperSafariSkillKey } from '../types';
import { expandLessonOccurrences } from './recurrence';

export interface ReportingPeriod {
  id: string;
  label: string;
  shortLabel: string;
  start: string;
  end: string;
}

export interface ReportStudent {
  id: string;
  fullName: string;
  joinedAt?: string;
  rosterIds?: string[];
}

export interface ReportQuestion {
  key: ReportQuestionKey;
  label: string;
  shortLabel: string;
}

export interface ReportTemplate {
  id: ReportTemplateId;
  label: string;
  questions: ReportQuestion[];
  intro?: string;
}

export const superSafariSkills: { key: SuperSafariSkillKey; title: string; description: string }[] = [
  { key: 'participation', title: 'Участие в уроке', description: 'Активно участвует во всех этапах урока: поёт песни из Super Safari, слушает истории, играет в игры.' },
  { key: 'teamwork', title: 'Работа с одноклассниками', description: 'Работает в парах, делится материалами и соблюдает очерёдность.' },
  { key: 'independence', title: 'Самостоятельная работа', description: 'Самостоятельно выполняет задания в рабочей тетради и на карточках, когда это требуется.' },
  { key: 'instructions', title: 'Инструкции на английском', description: 'Следует инструкциям преподавателя на английском: Stand up, Point to…, Show me…, Listen and circle.' },
  { key: 'focus', title: 'Концентрация', description: 'Сохраняет внимание на задании в течение 7–10 минут.' },
  {
    key: 'answersInEnglish',
    title: 'Ответы на английском',
    description: 'Отвечает на вопросы учителя на английском, в том числе коротко: Yes/No, It’s a…, I like…',
  },
  {
    key: 'usesVocabulary',
    title: 'Использование изученных слов',
    description: 'Показывает, называет и изображает изученные слова по темам My classroom, My family, My face и My toys.',
  },
  {
    key: 'remembersVocabulary',
    title: 'Запоминание слов и выражений',
    description: 'Запоминает слова и выражения из пройденных разделов и использует их в подходящей ситуации.',
  },
  {
    key: 'infersMeaning',
    title: 'Понимание новых слов по контексту',
    description: 'Учится догадываться о значении незнакомых слов по жестам, картинкам, контексту и простым пояснениям учителя.',
  },
];

const superSafariQuestions: ReportQuestion[] = [
  { key: 'superSafariUnit1', shortLabel: 'My classroom', label: 'My classroom: узнаёт и называет pencil, chair, bag, book, desk, rubber. Выполняет команды Stand up и Sit down.' },
  { key: 'superSafariUnit2', shortLabel: 'My family', label: 'My family: называет членов семьи (mum, dad, grandma, grandpa, sister, brother) и представляет их с помощью This is my…' },
  { key: 'superSafariUnit3', shortLabel: 'My face', label: 'My face: называет eyes, ears, nose, mouth, teeth, face. Описывает эмоции с помощью I’m / You’re happy/sad.' },
  { key: 'superSafariUnit4', shortLabel: 'My toys', label: 'My toys: называет ball, kite, rope, teddy, doll, plane. Рассказывает, какая у него игрушка, с помощью I’ve got a…' },
];

export const reportQuestions: ReportQuestion[] = [
  { key: 'participation', label: 'Насколько ребёнок включается в задания, отвечает и участвует в диалогах?', shortLabel: 'Активность на уроке' },
  { key: 'material', label: 'Усвоение пройденного материала', shortLabel: 'Материал' },
  { key: 'speaking', label: 'Разговорные навыки', shortLabel: 'Речь' },
  { key: 'readingWriting', label: 'Чтение и письменные навыки', shortLabel: 'Чтение и письмо' },
  { key: 'independence', label: 'Выполняет ли ребёнок задания самостоятельно, нужна ли подсказка, боится ли ошибаться и уверенно ли использует английский?', shortLabel: 'Самостоятельность и уверенность' },
  { key: 'progress', label: 'Каково общее впечатление учителя: заметный рост, стабильный результат или необходимость дополнительного закрепления?', shortLabel: 'Общий прогресс за период' },
];

export const commonTeacherQuestions = reportQuestions.filter(question => ['participation', 'independence', 'progress'].includes(question.key));

export const ff1SemesterOneQuestions: ReportQuestion[] = [
  {
    key: 'ff1Unit1',
    shortLabel: 'Знакомство и школа',
    label: 'Введение и Unit 1: приветствие и знакомство; счёт 1–10, дни недели и цвета; What’s this? It’s a…; школьные принадлежности; звуки a–d.',
  },
  {
    key: 'ff1Unit2',
    shortLabel: 'Игрушки',
    label: 'Unit 2 «Игрушки»: my/your; вопросы Is this…? и ответы Yes, it is / No, it isn’t; лексика по теме; звуки e–h.',
  },
  {
    key: 'ff1Unit3',
    shortLabel: 'Моё тело',
    label: 'Unit 3 «Моё тело»: he/she; this/these; единственное и множественное число; части тела; звуки i–l.',
  },
  {
    key: 'ff1Unit4',
    shortLabel: 'Профессии',
    label: 'Unit 4 «Профессии»: формы глагола to be; единственное и множественное число существительных; названия профессий; звуки m–p.',
  },
  {
    key: 'ff1Unit5',
    shortLabel: 'Спорт',
    label: 'Unit 5 «Спорт»: предлоги in, on, under; лексика по теме «Спорт»; звуки q–u.',
  },
  {
    key: 'ff1Unit6',
    shortLabel: 'Моя семья',
    label: 'Unit 6 «Моя семья»: притяжательный падеж; названия членов семьи; звуки v–z.',
  },
];

export const ff2SemesterOneQuestions: ReportQuestion[] = [
  {
    key: 'ff2Unit1',
    shortLabel: 'Welcome и школа',
    label: 'Welcome back и Unit 1 «Our new things»: числа 1–20, семья, цвета, игрушки и дни недели; I’ve got…; новые школьные принадлежности; This/That is…, These/Those are…; повторение алфавита.',
  },
  {
    key: 'ff2Unit2',
    shortLabel: 'Чувства',
    label: 'Unit 2 «They’re happy now!»: слова для описания чувств и состояний; формы глагола to be — am/is/are; чтение буквосочетаний ch, sh, th.',
  },
  {
    key: 'ff2Unit3',
    shortLabel: 'Я умею',
    label: 'Unit 3 «I can ride a bike!»: активности на улице; can/can’t в утверждениях, вопросах и ответах; предлоги места; чтение коротких гласных a, e, i, o, u.',
  },
  {
    key: 'ff2Unit4',
    shortLabel: 'Еда',
    label: 'Unit 4 «Have you got a milkshake?»: еда и числа 20–100; have/has got в вопросах и ответах; чтение буквосочетаний gr, br, fr.',
  },
  {
    key: 'ff2Unit5',
    shortLabel: 'Школьные предметы',
    label: 'Unit 5 «We’ve got English!»: школьные предметы и помещения школы; вопросы What/When have we got…?; формы our/their; чтение буквосочетаний dr, tr, cr.',
  },
  {
    key: 'ff2Unit6',
    shortLabel: 'После школы',
    label: 'Unit 6 «Let’s play after school!»: занятия после школы; дни недели и выражения every/on; утвердительные и отрицательные предложения в Present Simple; чтение буквосочетаний fl, pl, bl.',
  },
];

export const goGetterOneSemesterQuestions: ReportQuestion[] = [
  {
    key: 'gg1Unit0',
    shortLabel: 'Get started',
    label: 'Unit 0 «Get started»: английский в классе и простое приветствие; неопределённый артикль a/an; множественное число существительных; притяжательные прилагательные my/your.',
  },
  {
    key: 'gg1Unit1',
    shortLabel: 'Семья и друзья',
    label: 'Unit 1 «Family and friends»: семья, страны, национальности и места; притяжательная форма существительных и местоимения; глагол to be в утвердительной и отрицательной форме; письмо «Я и мои друзья».',
  },
  {
    key: 'gg1Unit2',
    shortLabel: 'Мои вещи',
    label: 'Unit 2 «My things»: одежда, личные и любимые вещи; this/that/these/those; to be с прилагательными, вопросы и краткие ответы; притяжательные прилагательные; знаки препинания.',
  },
  {
    key: 'gg1Unit3',
    shortLabel: 'В доме',
    label: 'Unit 3 «In the house»: дом, предметы быта и предлоги места; there is/there are в утверждениях, отрицаниях и вопросах; a/an и any; письмо «Моя спальня».',
  },
  {
    key: 'gg1Unit4',
    shortLabel: 'Обо мне',
    label: 'Unit 4 «About me»: лицо, волосы, части тела и описание человека; have got в утверждениях, отрицаниях, вопросах и кратких ответах; множественное число и притяжательные прилагательные; письмо «Мой любимый персонаж».',
  },
];

export const goGetterOneLaterQuestions: ReportQuestion[] = [
  {
    key: 'gg1LaterUnit5',
    shortLabel: 'Что я умею',
    label: 'Unit 5 «Things I can do»: может ли ребёнок рассказать, что умеет и не умеет делать, задать вопрос с can и дать краткий ответ, используя глаголы действия и сочетания с ride?',
  },
  {
    key: 'gg1LaterUnit6',
    shortLabel: 'Мой день',
    label: 'Unit 6 «My day»: может ли ребёнок рассказать о повседневных делах и своём выходном, назвать дни недели и месяцы, используя Present Simple и наречия частотности?',
  },
  {
    key: 'gg1LaterUnit7',
    shortLabel: 'Животные',
    label: 'Unit 7 «Animals»: может ли ребёнок описать диких и домашних животных и динозавров, задать вопросы и построить отрицания и краткие ответы в Present Simple?',
  },
  {
    key: 'gg1LaterUnit8',
    shortLabel: 'Мне это нравится',
    label: 'Unit 8 «Мне это нравится!»: может ли ребёнок рассказать о спорте, временах года, погоде и здоровом образе жизни, используя like, love, hate + noun/-ing, объектные местоимения и вопросительные слова?',
  },
];

export const goGetterTwoSemesterQuestions: ReportQuestion[] = [
  {
    key: 'gg2Unit0',
    shortLabel: 'Get started',
    label: 'Get started: страны и национальности, месяцы, глаголы действия, дом, одежда и прилагательные; повторение to be, have got, there is/there are и сочетаний to с прилагательными.',
  },
  {
    key: 'gg2Unit1',
    shortLabel: 'Одноклассники',
    label: 'Unit 1 «Classmates»: школьные предметы, канцелярия и места в школе; Present Simple в утверждениях, отрицаниях, вопросах и кратких ответах; наречия частоты; чтение, говорение и письмо о школьном дне.',
  },
  {
    key: 'gg2Unit2',
    shortLabel: 'Веселье с едой',
    label: 'Unit 2 «Fun with food»: еда, напитки и упаковки; исчисляемые и неисчисляемые существительные; how much/how many/a lot of; заказ еды, чтение рецептов и письмо о своём завтраке.',
  },
  {
    key: 'gg2Unit3',
    shortLabel: 'Техника для всех',
    label: 'Unit 3 «Technology for all»: техника, чувства и прилагательные с предлогами; Present Continuous в утвердительных и отрицательных предложениях; телефонные разговоры, чтение и письмо о технике.',
  },
  {
    key: 'gg2Unit4',
    shortLabel: 'Большой мир',
    label: 'Unit 4 «Big world»: географические объекты и описательные прилагательные; сравнительная и превосходная степени прилагательных; мировые рекорды, герои, дружба и письмо о лучшем друге.',
  },
];

export const familyFriendsStarterQuestions: ReportQuestion[] = [
  {
    key: 'ffStarterCommunication',
    shortLabel: 'Общение о себе',
    label: 'Может ли ребёнок поздороваться и попрощаться, назвать своё имя, ответить на вопросы What’s your name?, How are you? и How old are you?, используя короткие фразы?',
  },
  {
    key: 'ffStarterInstructions',
    shortLabel: 'Команды на уроке',
    label: 'Понимает ли ребёнок знакомые команды учителя (stand up, sit down, clap, jump, walk, stop), выполняет ли их и использует ли вежливую фразу May I come in?',
  },
  {
    key: 'ffStarterVocabulary',
    shortLabel: 'Слова и числа',
    label: 'Узнаёт и называет ли ребёнок изученные цвета, слова о погоде, числительные и знакомую лексику по картинкам и в игровых заданиях?',
  },
  {
    key: 'ffStarterSpeaking',
    shortLabel: 'Страна, семья и место',
    label: 'Может ли ребёнок сказать, из какой он страны, назвать членов семьи и описать расположение предмета с in, on, under, by, используя he/she и have got/has got по образцу?',
  },
  {
    key: 'ffStarterPhonics',
    shortLabel: 'Буквы и звуки',
    label: 'Узнаёт ли ребёнок изученные буквы алфавита, соотносит ли их со звуками и замечает ли сочетания ch, ck, sh, qu в знакомых словах?',
  },
  {
    key: 'ffStarterReadingWriting',
    shortLabel: 'Чтение и письмо',
    label: 'Может ли ребёнок соединять звуки в короткие слова, читать знакомые предложения и небольшие учебные истории с опорой, а также писать изученные буквы и выполнять письменные задания по образцу?',
  },
];

export const prepareTwoSemesterQuestions: ReportQuestion[] = [
  {
    key: 'prepare2Unit0',
    shortLabel: 'Знакомство и даты',
    label: 'Get started: может ли ребёнок представиться, спросить имя и назвать дату, используя лексику по темам «Класс», «Числа», «Даты» и знакомые конструкции be, have got, can, there is/there are, Present Simple?',
  },
  {
    key: 'prepare2Unit1',
    shortLabel: 'Спорт и игры',
    label: 'Unit 1 «Sports and games»: может ли ребёнок рассказать, каким спортом занимается и как часто, используя спортивную лексику и наречия частотности?',
  },
  {
    key: 'prepare2Unit2',
    shortLabel: 'Мой день',
    label: 'Unit 2 «This is my day»: может ли ребёнок описать обычное утро и сказать, что делает сейчас, различая Present Simple и Present Continuous и используя лексику распорядка дня и еды?',
  },
  {
    key: 'prepare2Unit3',
    shortLabel: 'Музыка',
    label: 'Unit 3 «Great sounds»: может ли ребёнок рассказать, какую музыку и инструменты любит или не любит, и выразить мнение с like, love, hate, don’t like + -ing?',
  },
  {
    key: 'prepare2Unit4',
    shortLabel: 'Эмоции и события',
    label: 'Unit 4 «It was awesome!»: может ли ребёнок описать прошедшее событие или вечеринку и вызванные ими чувства, используя эмоциональную лексику и was/were?',
  },
  {
    key: 'prepare2Unit5',
    shortLabel: 'История и даты',
    label: 'Unit 5 «Moments in history»: может ли ребёнок рассказать о событии в прошлом и назвать его дату, используя правильные глаголы в Past Simple и предлоги in/on с датами?',
  },
  {
    key: 'prepare2Unit6',
    shortLabel: 'Профессии и работа',
    label: 'Unit 6 «What a great job!»: может ли ребёнок спросить, чем человек занимался, и сказать, чего он не делал, используя лексику профессий, вопросы и отрицания в Past Simple?',
  },
];

const withCommonTeacherQuestions = (questions: ReportQuestion[]): ReportQuestion[] => [...questions, ...commonTeacherQuestions];

const generalTemplate: ReportTemplate = { id: 'general', label: 'Общая оценка прогресса', questions: reportQuestions };
const ff1SemesterOneTemplate: ReportTemplate = { id: 'ff1-semester1', label: 'Family and Friends 1 · первое полугодие · Units 1–6', questions: withCommonTeacherQuestions(ff1SemesterOneQuestions) };
const ff2SemesterOneTemplate: ReportTemplate = { id: 'ff2-semester1', label: 'Family and Friends 2 · первое полугодие · Units 1–6', questions: withCommonTeacherQuestions(ff2SemesterOneQuestions) };
const familyFriendsStarterTemplate: ReportTemplate = { id: 'ff-starter-4months', label: 'Family and Friends Starter · результаты за 4 месяца', questions: withCommonTeacherQuestions(familyFriendsStarterQuestions) };
const superSafariTemplate: ReportTemplate = {
  id: 'super-safari-semester1',
  label: 'Super Safari · первое полугодие · Units 1–4',
  intro: 'Вводная тема Hello! — приветствия, цвета, числа от 1 до 10 и фразы What’s your name? и I’m…',
  questions: withCommonTeacherQuestions(superSafariQuestions),
};
const goGetterOneSemesterTemplate: ReportTemplate = { id: 'go-getter1-semester1', label: 'Go Getter 1 · первое полугодие · Units 0–4', questions: withCommonTeacherQuestions(goGetterOneSemesterQuestions) };
const goGetterOneLaterTemplate: ReportTemplate = { id: 'go-getter1-units5-8', label: 'Go Getter 1 · первое полугодие · Units 5–8', questions: withCommonTeacherQuestions(goGetterOneLaterQuestions) };
const goGetterTwoSemesterTemplate: ReportTemplate = { id: 'go-getter2-semester1', label: 'Go Getter 2 · первое полугодие · Units 0–4', questions: withCommonTeacherQuestions(goGetterTwoSemesterQuestions) };
const prepareTwoSemesterTemplate: ReportTemplate = { id: 'prepare2-semester1', label: 'Prepare 2 · первое полугодие · Get started и Units 1–6', questions: withCommonTeacherQuestions(prepareTwoSemesterQuestions) };

export const reportRatingLabels: Record<ReportRating, string> = {
  excellent: 'Отлично',
  good: 'Хорошо',
  developing: 'Есть прогресс',
  attention: 'Требует внимания',
  notStudied: 'Не изучал(а)',
};

const normalizeCourseMarker = (value: string) => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[.,;–—-]+/g, ' ').replace(/\s+/g, ' ').trim();
const weekdayMarkers: Record<number, string> = { 1: 'пн', 2: 'вт', 3: 'ср', 4: 'чт', 5: 'пт', 6: 'сб', 7: 'вс' };

function lessonScheduleMarker(lesson: Lesson): string {
  const weekdays = lesson.recurrenceWeekdays?.length
    ? [...new Set(lesson.recurrenceWeekdays)].sort((left, right) => left - right)
    : [DateTime.fromISO(lesson.date).weekday];
  return `${weekdays.map(day => weekdayMarkers[day]).filter(Boolean).join(' ')} ${lesson.startTime}`.trim();
}

export function reportTemplateForGroup(group: Group | undefined, lessons: Lesson[], periodId: string): ReportTemplate {
  if (!group || !periodId.endsWith('-midyear')) return generalTemplate;
  const groupLessons = lessons.filter(lesson => lesson.groupId === group.id);
  const marker = normalizeCourseMarker([group.name, group.course, group.level, ...groupLessons.flatMap(lesson => [lesson.course, lesson.unit, lessonScheduleMarker(lesson)])].filter(Boolean).join(' '));
  const superSafariCourse = /\bsuper ?safari\b/.test(marker);
  if (superSafariCourse) {
    const namedSchedule = [group.name, group.course, group.level].some(value =>
      /(?:^|[ (])(?:пн|понедельник|понедельникам)(?: |\/)+(?:и )?(?:чт|четверг|четвергам) (?:в )?18:00(?:$|[ )])/.test(normalizeCourseMarker(value ?? '')));
    const weekdaysAtSix = new Set(groupLessons.filter(lesson => lesson.startTime === '18:00')
      .flatMap(lesson => lessonScheduleMarker(lesson).split(' ').slice(0, -1)));
    if (namedSchedule || (weekdaysAtSix.has('пн') && weekdaysAtSix.has('чт'))) return superSafariTemplate;
  }
  const familyFriendsStarterCourse = marker.includes('family and friends starter') || marker.includes('family & friends starter') || marker.includes('ff starter') || /(^| )ffs($| )/.test(marker);
  const familyFriendsStarterSchedules = ['ср пт 15:00', 'сб 12:30', 'суббота 12:30', 'субботам 12:30'];
  const superSafariSaturday = marker.includes('super safari')
    && ['сб 12:30', 'суббота 12:30', 'субботам 12:30'].some(schedule => marker.includes(schedule));
  if ((familyFriendsStarterCourse && familyFriendsStarterSchedules.some(schedule => marker.includes(schedule))) || superSafariSaturday) return familyFriendsStarterTemplate;
  const prepareTwoCourse = marker.includes('prepare 2') || marker.includes('prepare2') || /(^| )prep ?2($| )/.test(marker);
  if (prepareTwoCourse && marker.includes('ср пт 17:00')) return prepareTwoSemesterTemplate;
  const goGetterTwoCourse = marker.includes('go getter 2') || marker.includes('gogetter 2') || /(^| )gg ?2($| )/.test(marker);
  const goGetterTwoSchedules = ['пн чт 16:00', 'ср пт 16:00'];
  if (goGetterTwoCourse && goGetterTwoSchedules.some(schedule => marker.includes(schedule))) return goGetterTwoSemesterTemplate;
  const goGetterOneCourse = marker.includes('go getter 1') || marker.includes('gogetter 1') || /(^| )gg ?1($| )/.test(marker);
  const goGetterOnePartTwoCourse = marker.includes('go getter 1 part 2') || marker.includes('gogetter 1 part 2') || marker.includes('gg1 part 2');
  const kazantsevMerkuchyevPair = group.kind === 'pair'
    && marker.includes('казанцев артем')
    && marker.includes('меркучев никита');
  const goGetterOneLaterNamedSchedule = goGetterOnePartTwoCourse
    || kazantsevMerkuchyevPair
    || marker.includes('пн чт 18:50')
    || marker.includes('пн чт 18:55')
    || (group.kind === 'pair' && ['сб 11:30', 'суббота 11:30', 'субботам 11:30'].some(schedule => marker.includes(schedule)));
  const goGetterOneLaterCourseSchedule = marker.includes('пн чт 14:00') && marker.includes('алина');
  if (goGetterOneLaterNamedSchedule || (goGetterOneCourse && goGetterOneLaterCourseSchedule)) return goGetterOneLaterTemplate;
  const goGetterOneSchedules = ['пн чт 15:00', 'пн чт 17:00', 'пн чт 18:10'];
  if (goGetterOneCourse && goGetterOneSchedules.some(schedule => marker.includes(schedule))) return goGetterOneSemesterTemplate;
  const ff2Course = marker.includes('ff2') || marker.includes('family and friends 2') || marker.includes('family & friends 2');
  const ff2Schedules = ['пн чт 9:30', 'ср пт 9:30', 'ср пт 11:50'];
  if (ff2Course || ff2Schedules.some(schedule => marker.includes(schedule))) return ff2SemesterOneTemplate;
  const ff1Course = marker.includes('ff1') || marker.includes('family and friends 1') || marker.includes('family & friends 1');
  const ff1Schedules = ['пн чт 10:30', 'пн чт 11:00', 'ср пт 10:40'];
  return ff1Course || ff1Schedules.some(schedule => marker.includes(schedule)) ? ff1SemesterOneTemplate : generalTemplate;
}

export function reportQuestionsForTemplate(templateId?: ReportTemplateId): ReportQuestion[] {
  if (templateId === superSafariTemplate.id) return superSafariTemplate.questions;
  if (templateId === 'ff-starter-4months') return familyFriendsStarterTemplate.questions;
  if (templateId === 'prepare2-semester1') return prepareTwoSemesterTemplate.questions;
  if (templateId === 'ff1-semester1') return ff1SemesterOneTemplate.questions;
  if (templateId === 'ff2-semester1') return ff2SemesterOneTemplate.questions;
  if (templateId === 'go-getter1-semester1') return goGetterOneSemesterTemplate.questions;
  if (templateId === 'go-getter1-units5-8') return goGetterOneLaterTemplate.questions;
  if (templateId === 'go-getter2-semester1') return goGetterTwoSemesterTemplate.questions;
  return reportQuestions;
}

const normalizeName = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');

export function reportingPeriods(now = DateTime.now().setZone('Asia/Yekaterinburg')): ReportingPeriod[] {
  const startYear = now.month >= 8 ? now.year : now.year - 1;
  const academicYear = `${startYear}-${startYear + 1}`;
  return [
    { id: `${academicYear}-midyear`, label: `Первое полугодие ${startYear}/${String(startYear + 1).slice(-2)}`, shortLabel: 'Перед Новым годом', start: `${startYear}-09-01`, end: `${startYear}-12-31` },
    { id: `${academicYear}-final`, label: `Второе полугодие ${startYear}/${String(startYear + 1).slice(-2)}`, shortLabel: 'Итоговый в мае', start: `${startYear + 1}-01-01`, end: `${startYear + 1}-05-31` },
  ];
}

function timestampDate(value: unknown): string | undefined {
  if (!value || typeof (value as { toDate?: unknown }).toDate !== 'function') return undefined;
  const date = (value as { toDate: () => Date }).toDate();
  return Number.isNaN(date.getTime()) ? undefined : DateTime.fromJSDate(date).setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd');
}

const earliest = (values: Array<string | undefined>) => values.filter((value): value is string => Boolean(value)).sort()[0];

export function reportStudentsForGroup(lessons: Lesson[], groupId: string, canonicalStudents: Student[] = []): ReportStudent[] {
  const groupLessons = lessons.filter(lesson => lesson.groupId === groupId);
  const students = new Map<string, Pick<ReportStudent, 'id' | 'fullName'> & { rosterIds: Set<string>; joinedDates: string[] }>();
  groupLessons.forEach(lesson => (lesson.studentRoster ?? []).forEach(student => {
    const fullName = student.fullName.trim().replace(/\s+/g, ' ');
    if (!fullName) return;
    const key = normalizeName(fullName);
    const saved = students.get(key) ?? { id: student.id, fullName, rosterIds: new Set<string>(), joinedDates: [] };
    saved.rosterIds.add(student.id);
    if (student.joinedAt) saved.joinedDates.push(student.joinedAt);
    students.set(key, saved);
  }));
  return Array.from(students.entries()).map(([key, student]) => {
    const canonical = canonicalStudents.find(item => item.active !== false && (student.rosterIds.has(item.id) || normalizeName(item.fullName) === key));
    const rosterIds = Array.from(student.rosterIds).sort();
    const savedStatuses = groupLessons.flatMap(lesson => Object.entries(lesson.studentStatusByDate ?? {})
      .flatMap(([date, statuses]) => rosterIds.flatMap(id => statuses[id] ? [{ date, status: statuses[id] }] : [])));
    const firstSavedStatus = earliest(savedStatuses.map(({ date }) => date));
    const firstAttendance = earliest(savedStatuses.filter(({ status }) => status.attended).map(({ date }) => date));
    const createdAt = timestampDate(canonical?.createdAt);
    const legacyJoinedAt = canonical?.groupIds?.length === 1
      ? earliest([firstSavedStatus, createdAt])
      : firstSavedStatus ?? createdAt;
    const recordedJoinedAt = canonical?.groupJoinedAt?.[groupId]
      ?? earliest(student.joinedDates)
      ?? legacyJoinedAt;
    const joinedAt = earliest([recordedJoinedAt, firstAttendance]);
    const stableRosterId = rosterIds[0] ?? student.id;
    return { id: stableRosterId, fullName: student.fullName, rosterIds, ...(joinedAt ? { joinedAt } : {}) };
  }).sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'));
}

export function calculateReportStats(lessons: Lesson[], groupId: string, student: ReportStudent, period: ReportingPeriod, today = DateTime.now().setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd')): ParentReportStats {
  const end = period.end < today ? period.end : today;
  const groupLessons = lessons.filter(lesson => lesson.groupId === groupId);
  const groupStart = earliest(groupLessons.flatMap(lesson => expandLessonOccurrences(lesson).map(item => item.occurrenceDate).filter(date => date >= period.start && date <= end)));
  const countedFrom = [period.start, groupStart, student.joinedAt].filter((value): value is string => Boolean(value)).sort().at(-1) ?? period.start;
  const stats: ParentReportStats = { scheduled: 0, attended: 0, homeworkAssigned: 0, homeworkDone: 0, countedFrom };
  groupLessons.forEach(lesson => {
    const rosterStudent = (lesson.studentRoster ?? []).find(item => item.id === student.id || normalizeName(item.fullName) === normalizeName(student.fullName));
    expandLessonOccurrences(lesson).filter(item => item.occurrenceDate >= countedFrom && item.occurrenceDate <= end).forEach(item => {
      const statuses = lesson.studentStatusByDate?.[item.occurrenceDate];
      const historicalId = statuses && student.rosterIds?.find(id => statuses[id]);
      const status = (rosterStudent && statuses?.[rosterStudent.id]) ?? statuses?.[student.id]
        ?? (historicalId ? statuses?.[historicalId] : undefined);
      if (!rosterStudent && !status) return;
      stats.scheduled += 1;
      if (status?.attended) stats.attended += 1;
      if (status?.homeworkAssigned) {
        stats.homeworkAssigned += 1;
        if (status.homeworkDone) stats.homeworkDone += 1;
      }
    });
  });
  return stats;
}

const phrases: Record<ReportQuestionKey, Partial<Record<ReportRating, string>>> = {
  superSafariUnit1: {
    excellent: 'Уверенно называет школьные принадлежности и самостоятельно выполняет команды Stand up и Sit down.',
    good: 'Хорошо знает слова о школьных принадлежностях и обычно выполняет знакомые команды на английском.',
    developing: 'Постепенно запоминает названия школьных принадлежностей и всё чаще выполняет знакомые команды без подсказки.',
    attention: 'Стоит повторить названия школьных принадлежностей и потренировать команды Stand up и Sit down.',
  },
  superSafariUnit2: {
    excellent: 'Уверенно называет членов семьи и самостоятельно представляет их с помощью This is my…',
    good: 'Хорошо знает слова о семье и обычно правильно использует фразу This is my…',
    developing: 'Постепенно запоминает слова о семье и учится представлять близких по образцу This is my…',
    attention: 'Стоит повторить названия членов семьи и потренировать фразу This is my…',
  },
  superSafariUnit3: {
    excellent: 'Уверенно называет части лица и рассказывает об эмоциях с помощью I’m / You’re happy/sad.',
    good: 'Хорошо знает названия частей лица и обычно правильно говорит, кто рад или грустит.',
    developing: 'Постепенно запоминает названия частей лица и учится описывать эмоции с опорой на образец.',
    attention: 'Стоит повторить названия частей лица и потренировать фразы с I’m / You’re happy/sad.',
  },
  superSafariUnit4: {
    excellent: 'Уверенно называет игрушки и самостоятельно рассказывает о них с помощью I’ve got a…',
    good: 'Хорошо знает названия игрушек и обычно правильно строит фразу I’ve got a…',
    developing: 'Постепенно запоминает названия игрушек и учится рассказывать о них по образцу I’ve got a…',
    attention: 'Стоит повторить названия игрушек и потренировать фразу I’ve got a…',
  },
  participation: {
    excellent: 'На уроках очень активно включается в задания, охотно отвечает и участвует в диалогах.',
    good: 'На уроках работает стабильно, отвечает на вопросы и участвует в большинстве заданий и диалогов.',
    developing: 'Активность на уроках постепенно растёт: ребёнок всё чаще отвечает и включается в общую работу.',
    attention: 'Пока не всегда включается в задания и диалоги; важно чаще пробовать отвечать и участвовать в работе на уроке.',
  },
  material: {
    excellent: 'Уверенно усваивает пройденный материал и применяет его на практике.',
    good: 'Хорошо усваивает основную часть пройденного материала.',
    developing: 'Понимание материала развивается, отдельные темы требуют закрепления.',
    attention: 'Для уверенного усвоения материала требуется дополнительное повторение.',
  },
  speaking: {
    excellent: 'Уверенно использует английскую речь и отвечает полными фразами.',
    good: 'Показывает хорошие результаты в разговорных заданиях.',
    developing: 'В разговорной речи заметен прогресс.',
    attention: 'Разговорные навыки требуют дополнительной практики.',
  },
  readingWriting: {
    excellent: 'Уверенно справляется с чтением и письменными заданиями.',
    good: 'Показывает хорошие навыки чтения и письма.',
    developing: 'Навыки чтения и письма постепенно укрепляются.',
    attention: 'Чтению и письменным заданиям стоит уделить больше внимания.',
  },
  independence: {
    excellent: 'Выполняет задания самостоятельно и уверенно использует английский, спокойно относится к возможным ошибкам.',
    good: 'Большинство заданий выполняет самостоятельно и достаточно уверенно использует английский; изредка требуется подсказка.',
    developing: 'Постепенно становится самостоятельнее и увереннее, но иногда боится ошибиться и нуждается в поддержке учителя.',
    attention: 'При выполнении заданий пока часто требуется помощь; важно развивать уверенность и не бояться пробовать использовать английский.',
  },
  progress: {
    excellent: 'В целом за отчётный период показывает заметный рост и очень уверенный результат.',
    good: 'В целом за отчётный период показывает хороший стабильный результат и устойчивый прогресс.',
    developing: 'В целом за отчётный период есть положительные изменения, основные навыки продолжают развиваться.',
    attention: 'Общее впечатление показывает, что материалу требуется дополнительное закрепление через регулярное повторение и практику.',
  },
  ffStarterCommunication: {
    excellent: 'Уверенно здоровается и прощается, называет своё имя и самостоятельно отвечает на вопросы What’s your name?, How are you? и How old are you? короткими английскими фразами.',
    good: 'Хорошо использует знакомые фразы приветствия и прощания, называет себя и отвечает на вопросы об имени, настроении и возрасте; иногда требуется небольшая подсказка.',
    developing: 'Постепенно осваивает короткий диалог о себе. Узнаёт знакомые вопросы об имени, настроении и возрасте, но при построении ответа пока нужна опора на образец.',
    attention: 'Стоит повторить приветствие и прощание, а также вопросы What’s your name?, How are you?, How old are you? и короткие ответы на них.',
  },
  ffStarterInstructions: {
    excellent: 'Уверенно понимает и выполняет знакомые команды stand up, sit down, clap, jump, walk, stop и уместно использует вежливую фразу May I come in?.',
    good: 'Хорошо понимает большинство изученных команд stand up, sit down, clap, jump, walk, stop и правильно реагирует на них действием. Фразу May I come in? использует с небольшой подсказкой.',
    developing: 'Постепенно запоминает английские команды на уроке. Часть инструкций выполняет самостоятельно, для остальных пока требуется жест или подсказка учителя.',
    attention: 'Рекомендуется закрепить команды stand up, sit down, clap, jump, walk, stop и фразу May I come in?.',
  },
  ffStarterVocabulary: {
    excellent: 'Уверенно называет изученные цвета, слова о погоде и числительные, быстро узнаёт знакомую лексику по картинкам и использует её в игровых заданиях.',
    good: 'Хорошо знает изученные цвета, слова о погоде и числа. Большую часть знакомой лексики узнаёт и называет без помощи.',
    developing: 'Изученная лексика постепенно закрепляется. Ребёнок узнаёт знакомые слова, но при назывании цветов, погоды или чисел иногда требуется подсказка.',
    attention: 'Стоит повторить изученные цвета, слова о погоде и числительные, используя картинки, карточки и короткие игровые задания.',
  },
  ffStarterSpeaking: {
    excellent: 'Уверенно говорит, из какой он страны, называет членов семьи и описывает положение предметов с in, on, under, by. Правильно использует he/she и знакомые фразы с have got/has got.',
    good: 'Хорошо справляется с темами «Страны», «Семья» и «Где находится предмет». В основном правильно использует in, on, under, by, he/she и have got/has got.',
    developing: 'Постепенно учится говорить о стране и семье и описывать расположение предметов. При выборе предлогов, he/she и have got/has got пока иногда нужна опора на образец.',
    attention: 'Рекомендуется повторить названия стран и членов семьи, предлоги in, on, under, by, а также фразы с he/she и have got/has got.',
  },
  ffStarterPhonics: {
    excellent: 'Уверенно узнаёт изученные буквы, правильно соотносит их со звуками и замечает сочетания ch, ck, sh, qu в знакомых словах.',
    good: 'Хорошо узнаёт большую часть изученных букв и звуков и в основном правильно читает знакомые слова с ch, ck, sh, qu.',
    developing: 'Связь между буквами и звуками постепенно закрепляется. При узнавании отдельных букв и сочетаний ch, ck, sh, qu иногда требуется подсказка.',
    attention: 'Стоит повторить изученные буквы и соответствующие им звуки, отдельно потренировав сочетания ch, ck, sh и qu в знакомых словах.',
  },
  ffStarterReadingWriting: {
    excellent: 'Уверенно соединяет изученные звуки в короткие слова, читает знакомые предложения и небольшие учебные истории с пониманием, аккуратно пишет буквы и выполняет задания по образцу.',
    good: 'Хорошо читает знакомые короткие слова и отработанные предложения, понимает смысл с опорой на картинку и справляется с письмом изученных букв.',
    developing: 'Навыки чтения и письма постепенно развиваются. Короткие слова и предложения читает с поддержкой учителя, письменные задания выполняет по образцу.',
    attention: 'Рекомендуется чаще тренировать слияние звуков в короткие слова, чтение знакомых предложений и написание изученных букв по образцу.',
  },
  prepare2Unit0: {
    excellent: 'Уверенно представляется, спрашивает имя собеседника и называет дату. Свободно использует изученную лексику по темам «Класс», «Числа», «Даты» и знакомые конструкции be, have got, can, there is/there are и Present Simple.',
    good: 'Хорошо умеет представиться, спросить имя и назвать дату. В основном правильно использует классную лексику, числа и изученные конструкции be, have got, can, there is/there are и Present Simple.',
    developing: 'Постепенно закрепляет умение представляться и говорить о датах. При выборе между be, have got, can, there is/there are и Present Simple иногда требуется подсказка.',
    attention: 'Стоит повторить фразы знакомства, числа и даты, а также основные конструкции be, have got, can, there is/there are и Present Simple.',
  },
  prepare2Unit1: {
    excellent: 'Уверенно рассказывает о спорте и спортивном инвентаре, описывает свои привычки и правильно использует наречия частотности.',
    good: 'Хорошо знает спортивную лексику и может рассказать, каким спортом занимается и как часто, в основном правильно располагая наречия частотности.',
    developing: 'Спортивная лексика постепенно закрепляется. Ребёнок рассказывает о своих занятиях по образцу, но при использовании наречий частотности иногда нужна помощь.',
    attention: 'Рекомендуется повторить названия видов спорта и инвентаря и потренировать фразы о привычках с наречиями частотности.',
  },
  prepare2Unit2: {
    excellent: 'Уверенно описывает свой распорядок дня и еду, правильно различает Present Simple для обычных действий и Present Continuous для происходящего сейчас.',
    good: 'Хорошо рассказывает об обычном утре и о том, что делает сейчас. В большинстве заданий правильно выбирает Present Simple или Present Continuous.',
    developing: 'Постепенно учится описывать распорядок дня. При выборе между Present Simple и Present Continuous и построении письменного абзаца иногда требуется подсказка.',
    attention: 'Стоит повторить лексику распорядка дня и еды и различие между Present Simple и Present Continuous.',
  },
  prepare2Unit3: {
    excellent: 'Уверенно говорит о музыке и инструментах, подробно выражает своё мнение и правильно использует like, love, hate, don’t like с формой -ing.',
    good: 'Хорошо знает музыкальную лексику и может сказать, что любит или не любит слушать и играть, в основном правильно используя like/love/hate/don’t like + -ing.',
    developing: 'Постепенно учится выражать музыкальные предпочтения. При выборе лексики и формы -ing после like, love, hate, don’t like иногда нужна помощь.',
    attention: 'Рекомендуется повторить названия музыкальных инструментов и конструкции like, love, hate, don’t like + -ing.',
  },
  prepare2Unit4: {
    excellent: 'Уверенно описывает прошедшее событие или вечеринку и свои чувства, правильно используя эмоциональные прилагательные и формы was/were.',
    good: 'Хорошо понимает отзывы о событиях и может рассказать, какой была вечеринка и какие чувства она вызвала. Формы was/were в основном использует правильно.',
    developing: 'Постепенно осваивает описание событий и эмоций в прошлом. При выборе was/were и оценочных прилагательных иногда требуется подсказка.',
    attention: 'Стоит повторить лексику эмоций и оценочные прилагательные, а также употребление was/were при описании прошедших событий.',
  },
  prepare2Unit5: {
    excellent: 'Уверенно рассказывает об историческом событии и называет его дату, правильно образует Past Simple правильных глаголов и использует in/on с датами.',
    good: 'Хорошо понимает короткие тексты об исторических событиях и может передать основную информацию. Past Simple правильных глаголов и in/on с датами в основном усвоены.',
    developing: 'Постепенно учится рассказывать о событиях прошлого. В формах правильных глаголов Past Simple и выборе in/on с датами иногда требуется помощь.',
    attention: 'Рекомендуется повторить правильные глаголы в Past Simple, историческую лексику и употребление предлогов in/on с датами.',
  },
  prepare2Unit6: {
    excellent: 'Уверенно говорит о профессиях и работе, задаёт вопросы об опыте человека и правильно строит вопросы и отрицания в Past Simple.',
    good: 'Хорошо знает названия профессий и может спросить, чем человек занимался, и сказать, чего он не делал. Вопросы и отрицания в Past Simple в основном строит правильно.',
    developing: 'Постепенно осваивает разговор о профессиях и работе. При построении вопросов и отрицаний в Past Simple иногда нужна подсказка.',
    attention: 'Стоит повторить лексику профессий и порядок слов в вопросах и отрицательных предложениях Past Simple.',
  },
  ff1Unit1: {
    excellent: 'Уверенно использует фразы приветствия и знакомства, считает до 10, называет дни недели, цвета и школьные принадлежности. Правильно строит ответы What’s this? — It’s a… и хорошо различает начальные звуки a–d.',
    good: 'Хорошо справляется с приветствием и знакомством, знает счёт, основные цвета и школьные принадлежности. Конструкция What’s this? — It’s a… и звуки a–d в основном усвоены.',
    developing: 'Узнаёт основную лексику по знакомству и школьным принадлежностям, постепенно осваивает счёт, цвета и конструкцию What’s this? — It’s a…. Иногда требуется подсказка при воспроизведении слов и звуков a–d.',
    attention: 'Стоит повторить фразы знакомства, счёт 1–10, дни недели, цвета и школьные принадлежности. Дополнительного закрепления требуют конструкция What’s this? — It’s a… и звуки a–d.',
  },
  ff1Unit2: {
    excellent: 'Уверенно называет игрушки, правильно использует my/your и самостоятельно отвечает на вопросы Is this…? — Yes, it is / No, it isn’t. Хорошо различает звуки e–h.',
    good: 'Хорошо знает лексику по теме «Игрушки», в основном правильно использует my/your и конструкцию Is this…?. Звуки e–h усвоены.',
    developing: 'Постепенно осваивает названия игрушек и конструкции с my/your и Is this…?. В ответах и звуках e–h иногда нужна подсказка.',
    attention: 'Рекомендуется повторить названия игрушек, различие my/your и полные ответы на вопросы Is this…?. Также стоит закрепить звуки e–h.',
  },
  ff1Unit3: {
    excellent: 'Уверенно называет части тела, различает he/she и правильно использует this/these, а также формы единственного и множественного числа. Хорошо узнаёт звуки i–l.',
    good: 'Хорошо знает части тела и в большинстве заданий правильно использует he/she и this/these. Единственное и множественное число и звуки i–l в основном усвоены.',
    developing: 'Лексика по теме «Моё тело» постепенно закрепляется. При выборе he/she, this/these и форм множественного числа иногда требуется подсказка; продолжается работа со звуками i–l.',
    attention: 'Нужно повторить части тела, различие he/she и this/these, а также образование множественного числа. Дополнительной практики требуют звуки i–l.',
  },
  ff1Unit4: {
    excellent: 'Уверенно называет профессии, правильно использует изученные формы глагола to be и различает единственное и множественное число существительных. Хорошо узнаёт звуки m–p.',
    good: 'Хорошо знает названия профессий и в основном правильно использует формы глагола to be. Формы числа существительных и звуки m–p усвоены достаточно уверенно.',
    developing: 'Постепенно осваивает лексику по теме «Профессии» и формы глагола to be. При выборе единственного или множественного числа и в работе со звуками m–p иногда нужна помощь.',
    attention: 'Стоит повторить названия профессий, формы глагола to be и образование множественного числа существительных. Также необходимо закрепить звуки m–p.',
  },
  ff1Unit5: {
    excellent: 'Уверенно использует лексику по теме «Спорт» и правильно определяет положение предметов с помощью in, on, under. Хорошо различает звуки q–u.',
    good: 'Хорошо знает спортивную лексику и в большинстве заданий правильно использует предлоги in, on, under. Звуки q–u в основном усвоены.',
    developing: 'Лексика по теме «Спорт» постепенно закрепляется. При выборе in, on или under и в работе со звуками q–u иногда требуется подсказка.',
    attention: 'Рекомендуется повторить спортивную лексику, предлоги in, on, under и звуки q–u.',
  },
  ff1Unit6: {
    excellent: 'Уверенно называет членов семьи и правильно использует притяжательный падеж в изученных конструкциях. Хорошо узнаёт и произносит звуки v–z.',
    good: 'Хорошо знает лексику по теме «Моя семья» и в основном правильно использует притяжательный падеж. Звуки v–z усвоены.',
    developing: 'Постепенно осваивает названия членов семьи и притяжательный падеж. В построении фраз и произношении звуков v–z иногда требуется подсказка.',
    attention: 'Стоит повторить названия членов семьи, конструкции с притяжательным падежом и звуки v–z.',
  },
  ff2Unit1: {
    excellent: 'Уверенно использует лексику вводного раздела и темы «Our new things»: считает до 20, называет цвета, игрушки, дни недели и новые школьные принадлежности. Правильно употребляет I’ve got…, This/That is… и These/Those are…, хорошо знает английский алфавит.',
    good: 'Хорошо помнит числа 1–20, основную лексику и школьные принадлежности. В большинстве заданий правильно использует I’ve got…, This/That и These/Those; алфавит усвоен.',
    developing: 'Постепенно закрепляет числа, дни недели и школьную лексику. При выборе This/That, These/Those и построении фраз с I’ve got… иногда требуется подсказка; продолжается повторение алфавита.',
    attention: 'Стоит повторить числа 1–20, дни недели, цвета и школьные принадлежности. Дополнительной практики требуют I’ve got…, различие This/That и These/Those, а также алфавит.',
  },
  ff2Unit2: {
    excellent: 'Уверенно описывает чувства и состояния, правильно выбирает формы глагола to be — am, is, are. Хорошо читает слова с буквосочетаниями ch, sh и th.',
    good: 'Хорошо знает слова по теме «Чувства» и в основном правильно использует am/is/are. Буквосочетания ch, sh и th читает достаточно уверенно.',
    developing: 'Лексика по теме «Чувства» постепенно закрепляется. При выборе am, is или are и чтении ch, sh, th иногда нужна подсказка.',
    attention: 'Рекомендуется повторить названия чувств и состояний, формы am/is/are и чтение буквосочетаний ch, sh, th.',
  },
  ff2Unit3: {
    excellent: 'Уверенно рассказывает об активностях и правильно использует can/can’t в утверждениях, вопросах и ответах. Хорошо понимает предлоги места и читает слова с короткими гласными a, e, i, o, u.',
    good: 'Хорошо знает лексику по теме активностей, в основном правильно строит фразы с can/can’t и использует предлоги места. Короткие гласные читает уверенно.',
    developing: 'Постепенно осваивает конструкции с can/can’t и предлоги места. При ответах на вопросы и чтении коротких гласных иногда требуется подсказка.',
    attention: 'Стоит повторить лексику по активностям, вопросы и ответы с can/can’t, предлоги места и чтение коротких гласных a, e, i, o, u.',
  },
  ff2Unit4: {
    excellent: 'Уверенно называет продукты и считает десятками до 100. Правильно использует have/has got в вопросах и ответах и хорошо читает слова с буквосочетаниями gr, br, fr.',
    good: 'Хорошо знает лексику по теме «Еда» и числа 20–100. В большинстве заданий правильно использует have/has got; сочетания gr, br, fr читает достаточно уверенно.',
    developing: 'Лексика по теме «Еда» и числа 20–100 постепенно закрепляются. В вопросах с have/has got и чтении gr, br, fr иногда нужна подсказка.',
    attention: 'Рекомендуется повторить названия продуктов, числа 20–100, вопросы и ответы с have/has got, а также буквосочетания gr, br, fr.',
  },
  ff2Unit5: {
    excellent: 'Уверенно называет школьные предметы и помещения школы, задаёт вопросы What/When have we got…? и отвечает на них. Правильно использует our/their и хорошо читает сочетания dr, tr, cr.',
    good: 'Хорошо знает школьные предметы и в основном правильно строит вопросы о расписании. Формы our/their и буквосочетания dr, tr, cr усвоены.',
    developing: 'Постепенно закрепляет названия школьных предметов и вопросы What/When have we got…?. При выборе our/their и чтении dr, tr, cr иногда требуется помощь.',
    attention: 'Стоит повторить школьные предметы и помещения, вопросы What/When have we got…?, различие our/their и чтение буквосочетаний dr, tr, cr.',
  },
  ff2Unit6: {
    excellent: 'Уверенно рассказывает о занятиях после школы, правильно связывает их с днями недели и использует утвердительные и отрицательные предложения в Present Simple. Хорошо читает сочетания fl, pl, bl.',
    good: 'Хорошо знает лексику по теме «После школы» и в основном правильно использует дни недели и отрицание в Present Simple. Буквосочетания fl, pl, bl усвоены.',
    developing: 'Постепенно учится рассказывать о занятиях после школы и связывать их с днями недели. В отрицательных предложениях и чтении fl, pl, bl иногда нужна подсказка.',
    attention: 'Рекомендуется повторить занятия после школы, выражения с днями недели, утвердительные и отрицательные предложения в Present Simple и сочетания fl, pl, bl.',
  },
  gg1Unit0: {
    excellent: 'Уверенно использует простые приветствия и английские фразы для работы в классе. Правильно выбирает a/an, образует множественное число существительных и употребляет my/your.',
    good: 'Хорошо понимает простые приветствия и основную лексику классного общения. В большинстве заданий правильно использует a/an, множественное число и my/your.',
    developing: 'Постепенно осваивает приветствия и английский в классе. При выборе a/an, образовании множественного числа и использовании my/your иногда требуется подсказка.',
    attention: 'Стоит повторить простые приветствия, классные инструкции, артикли a/an, множественное число существительных и my/your.',
  },
  gg1Unit1: {
    excellent: 'Уверенно говорит о семье и друзьях, называет страны, национальности и места. Правильно использует притяжательную форму существительных и глагол to be в утвердительных и отрицательных предложениях; умеет написать короткий связный текст о себе и друзьях.',
    good: 'Хорошо знает лексику по темам «Семья и друзья», страны и национальности. В основном правильно использует притяжательные формы и глагол to be, соблюдает заглавные буквы в письме.',
    developing: 'Лексика по теме семьи, стран и национальностей постепенно закрепляется. В притяжательных формах, выборе формы to be и письменном рассказе иногда нужна помощь.',
    attention: 'Рекомендуется повторить семью, страны, национальности и места, притяжательную форму существительных, формы to be и правила использования заглавных букв.',
  },
  gg1Unit2: {
    excellent: 'Уверенно называет одежду и личные вещи, правильно различает this/that/these/those и строит вопросы с глаголом to be и краткие ответы. Хорошо использует притяжательные прилагательные и знаки препинания.',
    good: 'Хорошо знает лексику по теме «Мои вещи» и в основном правильно использует this/that/these/those, to be с прилагательными и краткие ответы. Письменные задания выполняет аккуратно.',
    developing: 'Постепенно осваивает названия одежды и вещей. При выборе this/that/these/those, построении вопросов с to be и расстановке знаков препинания иногда требуется подсказка.',
    attention: 'Стоит повторить одежду и личные вещи, различие this/that/these/those, вопросы и краткие ответы с to be, притяжательные прилагательные и пунктуацию.',
  },
  gg1Unit3: {
    excellent: 'Уверенно описывает дом и предметы быта, правильно использует предлоги места и конструкции there is/there are в утверждениях, отрицаниях и вопросах. Хорошо различает a/an и any и умеет описать свою комнату письменно.',
    good: 'Хорошо знает лексику по теме «В доме» и предлоги места. В большинстве заданий правильно использует there is/there are, a/an и any; письменное описание комнаты получается понятным.',
    developing: 'Лексика по теме дома постепенно закрепляется. В конструкциях there is/there are, предлогах места и выборе a/an или any иногда нужна помощь.',
    attention: 'Рекомендуется повторить дом и предметы быта, предлоги места, все формы there is/there are, а также различие a/an и any.',
  },
  gg1Unit4: {
    excellent: 'Уверенно описывает внешность и части тела, правильно использует have got в утверждениях, отрицаниях, вопросах и кратких ответах. Хорошо применяет множественное число и притяжательные прилагательные и умеет написать связный текст о любимом персонаже.',
    good: 'Хорошо знает лексику по темам «Лицо», «Волосы» и «Части тела». В основном правильно использует have got, множественное число и притяжательные прилагательные; письменный текст делит на понятные части.',
    developing: 'Постепенно учится описывать внешность и персонажей. В формах have got, множественном числе, притяжательных прилагательных и построении письменного текста иногда требуется подсказка.',
    attention: 'Стоит повторить лексику по внешности и частям тела, все формы have got, множественное число, притяжательные прилагательные и деление текста на абзацы.',
  },
  gg1LaterUnit5: {
    excellent: 'Уверенно рассказывает, что умеет и не умеет делать, правильно строит утверждения, отрицания и вопросы с can и даёт краткие ответы. Хорошо знает глаголы действия и сочетания с ride.',
    good: 'Хорошо использует глаголы действия и может рассказать о своих умениях. В большинстве заданий правильно строит формы с can и употребляет сочетания с ride.',
    developing: 'Постепенно учится говорить о своих умениях. В отрицаниях, вопросах и кратких ответах с can и сочетаниях с ride иногда требуется подсказка.',
    attention: 'Стоит повторить глаголы действия, сочетания с ride, а также утверждения, отрицания, вопросы и краткие ответы с can.',
  },
  gg1LaterUnit6: {
    excellent: 'Уверенно рассказывает о повседневных делах и своём выходном, правильно использует Present Simple и наречия частотности, хорошо знает дни недели и месяцы.',
    good: 'Хорошо знает лексику повседневных дел, дни недели и месяцы. В основном правильно строит утвердительные предложения в Present Simple и использует наречия частотности.',
    developing: 'Постепенно учится рассказывать о своём дне и выходном. В формах Present Simple и расположении наречий частотности иногда нужна помощь.',
    attention: 'Рекомендуется повторить повседневные дела, дни недели, месяцы, утвердительную форму Present Simple и наречия частотности.',
  },
  gg1LaterUnit7: {
    excellent: 'Уверенно описывает диких и домашних животных и динозавров, использует подходящие прилагательные и правильно строит отрицания, вопросы и краткие ответы в Present Simple.',
    good: 'Хорошо знает лексику по теме животных и может составить понятное описание. Вопросы, отрицания и краткие ответы в Present Simple в основном строит правильно.',
    developing: 'Лексика по теме диких и домашних животных и динозавров постепенно закрепляется. При описании животных и построении вопросов и отрицаний в Present Simple иногда требуется подсказка.',
    attention: 'Стоит повторить названия диких и домашних животных, прилагательные и формы вопросов, отрицаний и кратких ответов в Present Simple.',
  },
  gg1LaterUnit8: {
    excellent: 'Уверенно рассказывает о спорте, временах года, погоде и здоровом образе жизни. Правильно использует like, love, hate + noun/-ing, объектные местоимения и вопросительные слова.',
    good: 'Хорошо выражает свои предпочтения и использует лексику спорта, времён года и погоды. Конструкции like/love/hate + noun/-ing и объектные местоимения в основном усвоены.',
    developing: 'Постепенно учится говорить о предпочтениях и образе жизни. При выборе формы после like, love, hate, объектных местоимений и вопросительных слов иногда нужна помощь.',
    attention: 'Рекомендуется повторить спорт, времена года, погоду, конструкции like, love, hate + noun/-ing, объектные местоимения и вопросительные слова.',
  },
  gg2Unit0: {
    excellent: 'Уверенно использует лексику по странам, национальностям, месяцам, действиям, дому и одежде. Правильно применяет to be, have got и there is/there are и хорошо сочетает прилагательные с изученными конструкциями.',
    good: 'Хорошо помнит основную лексику вводного раздела и в большинстве заданий правильно использует to be, have got и there is/there are.',
    developing: 'Постепенно закрепляет лексику вводного раздела. При выборе между to be, have got и there is/there are иногда требуется подсказка.',
    attention: 'Стоит повторить страны, национальности, месяцы, глаголы действия, дом, одежду и основные конструкции to be, have got, there is/there are.',
  },
  gg2Unit1: {
    excellent: 'Уверенно говорит о школе и одноклассниках, использует школьную лексику и наречия частоты. Правильно строит утверждения, отрицания, вопросы и краткие ответы в Present Simple и умеет написать связный текст о своём школьном дне.',
    good: 'Хорошо знает школьные предметы, канцелярию и места в школе. В основном правильно использует Present Simple и наречия частоты; письменный рассказ о школьном дне получается понятным.',
    developing: 'Школьная лексика постепенно закрепляется. В отрицаниях, вопросах, кратких ответах Present Simple и наречиях частоты иногда нужна помощь.',
    attention: 'Рекомендуется повторить школьные предметы и места, все формы Present Simple, наречия частоты и структуру письменного рассказа о школьном дне.',
  },
  gg2Unit2: {
    excellent: 'Уверенно использует лексику по теме «Еда и напитки», называет упаковки и правильно различает исчисляемые и неисчисляемые существительные. Грамотно употребляет how much, how many и a lot of, может сделать заказ и написать о своём завтраке.',
    good: 'Хорошо знает продукты, напитки и упаковки. В большинстве заданий правильно использует how much/how many и a lot of и справляется с диалогом заказа еды.',
    developing: 'Лексика по теме еды постепенно закрепляется. При различении исчисляемых и неисчисляемых существительных и выборе how much или how many иногда требуется подсказка.',
    attention: 'Стоит повторить еду, напитки, упаковки, исчисляемые и неисчисляемые существительные, how much/how many и a lot of.',
  },
  gg2Unit3: {
    excellent: 'Уверенно говорит о технике и чувствах, правильно использует прилагательные с предлогами. Грамотно строит утвердительные и отрицательные предложения в Present Continuous, поддерживает простой телефонный разговор и умеет написать о технике, которой пользуется.',
    good: 'Хорошо знает лексику по теме «Техника» и в основном правильно использует Present Continuous. Справляется с телефонными диалогами и письменным описанием любимой техники.',
    developing: 'Лексика по теме техники постепенно закрепляется. В формах Present Continuous, прилагательных с предлогами и телефонных фразах иногда нужна помощь.',
    attention: 'Рекомендуется повторить названия техники, чувства, прилагательные с предлогами и утвердительные и отрицательные формы Present Continuous.',
  },
  gg2Unit4: {
    excellent: 'Уверенно называет географические объекты и использует описательные прилагательные. Правильно образует сравнительную и превосходную степени, обсуждает мировые рекорды и героев и умеет написать связный текст о лучшем друге.',
    good: 'Хорошо знает географическую лексику и в большинстве заданий правильно использует сравнительную и превосходную степени прилагательных. Устные и письменные описания получаются понятными.',
    developing: 'Географическая лексика постепенно закрепляется. При образовании сравнительной и превосходной степеней и построении развёрнутого описания иногда требуется подсказка.',
    attention: 'Стоит повторить географические объекты, описательные прилагательные, сравнительную и превосходную степени и структуру текста о человеке.',
  },
};

export function reportLearningNote(stats: ParentReportStats): string | undefined {
  const { scheduled, attended, homeworkAssigned, homeworkDone } = stats;
  const lowAttendance = scheduled > 0 && attended * 4 < scheduled * 3;
  const incompleteHomework = homeworkAssigned > 0 && homeworkDone < homeworkAssigned;
  if (!lowAttendance && !incompleteHomework) return undefined;

  const observations: string[] = [];
  if (lowAttendance) observations.push(`В журнале отмечено посещение ${attended} из ${scheduled} занятий.`);
  if (incompleteHomework) observations.push(`В журнале отмечено выполнение ${homeworkDone} из ${homeworkAssigned} заданных домашних работ.`);

  const advice = lowAttendance && incompleteHomework
    ? 'При пропусках занятий и нерегулярной домашней практике материал может закрепляться медленнее. Регулярное посещение и выполнение домашних заданий помогут увереннее двигаться дальше.'
    : lowAttendance
      ? 'После пропусков бывает сложнее усваивать новые темы. По возможности посещайте занятия регулярно, а после пропуска уделите немного времени повторению.'
      : 'Когда домашняя практика нерегулярна, материал закрепляется медленнее. Попробуйте выделять немного времени между уроками на домашние задания, чтобы увереннее применять пройденное.';
  return [...observations, advice].join(' ');
}

export function generateParentReportText(input: {
  studentName: string;
  templateId?: ReportTemplateId;
  stats: ParentReportStats;
  answers: Partial<Record<ReportQuestionKey, ReportRating>>;
  skillAssessments?: ReportSkillAssessments;
  teacherComment?: string;
  controlEarned?: number | null;
  controlMax?: number | null;
  controlNotes?: string;
  recommendation?: string;
}): string {
  const sections: string[] = [];
  const countedFrom = input.stats.countedFrom
    ? `Подсчёт ведётся с ${DateTime.fromISO(input.stats.countedFrom).setLocale('ru').toFormat('d MMMM yyyy')}. `
    : '';
  const homeworkSentence = input.stats.homeworkAssigned
    ? `Выполнено ${input.stats.homeworkDone} из ${input.stats.homeworkAssigned} заданных домашних работ.`
    : 'Домашние работы, подлежащие проверке, за этот период не зафиксированы.';
  sections.push(`${input.studentName}: ${countedFrom}За отчётный период посещено ${input.stats.attended} из ${input.stats.scheduled} занятий. ${homeworkSentence}`);
  const questions = reportQuestionsForTemplate(input.templateId);
  const assessment = questions.flatMap(question => {
    const rating = input.answers[question.key];
    const phrase = rating ? phrases[question.key][rating] : undefined;
    return phrase ? [phrase] : [];
  }).join(' ');
  if (assessment) sections.push(assessment);
  if (questions.some(question => input.answers[question.key] === 'notStudied')) {
    sections.push('Темы, которые проходили до присоединения ребёнка к группе или ещё не были изучены, не включались в оценивание.');
  }
  if (input.templateId === superSafariTemplate.id) {
    const skills = superSafariSkills.flatMap(({ key, title }) => {
      const assessment = input.skillAssessments?.[key];
      const status = assessment?.status === 'demonstrated' ? 'проявляет' : assessment?.status === 'inProgress' ? 'в процессе' : '';
      const comment = assessment?.comment.trim();
      const detail = [status, comment].filter(Boolean).join('. ');
      return detail ? [`${title} — ${detail}${/[.!?]$/.test(detail) ? '' : '.'}`] : [];
    });
    if (skills.length) sections.push(`Навыки на уроке:\n${skills.join('\n')}`);
  }
  if (input.teacherComment?.trim()) sections.push(input.teacherComment.trim());
  if (typeof input.controlEarned === 'number' && typeof input.controlMax === 'number' && input.controlMax > 0) {
    const notes = input.controlNotes?.trim().replace(/[.!?]+$/, '');
    sections.push(`Результат контрольной работы — ${input.controlEarned} из ${input.controlMax} баллов.${notes ? ` Основные сложности: ${notes}.` : ''}`);
  } else if (input.controlNotes?.trim()) {
    sections.push(`Комментарий по контрольной работе: ${input.controlNotes.trim()}.`);
  }
  if (input.recommendation?.trim()) sections.push(`Рекомендация: ${input.recommendation.trim().replace(/[.!?]+$/, '')}.`);
  return sections.join('\n\n');
}

export function parentReportId(schoolId: string, periodId: string, groupId: string, studentId: string) {
  return `${schoolId}__${periodId}__${groupId}__${studentId}`;
}
