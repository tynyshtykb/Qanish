import placesJson from '../data/places.json';
import sourcesJson from '../data/sources.json';
import disputesJson from '../data/disputes.json';
import timelineJson from '../data/timeline.json';
import tourJson from '../data/tour.json';
import quizJson from '../data/quiz.json';
import surveyJson from '../data/survey.json';
import unverifiedJson from '../data/unverified.json';
import peopleJson from '../data/people.json';
import type { Dispute, Person, Place, QuizQ, Source, Survey, TimelineItem, TourStep, UnverifiedItem } from '../types';

/** Route stops in expedition order. */
export const PLACES: Place[] = (placesJson as unknown as Place[]).slice().sort((a, b) => a.order - b.order);
export const LAST_STOP = PLACES.length - 1;
export const PLACE_INDEX = new Map(PLACES.map((p, i) => [p.id, i]));
export const placeById = (id: string | null | undefined): Place | undefined =>
  id == null ? undefined : PLACES[PLACE_INDEX.get(id) ?? -1];

export const SOURCES = sourcesJson as unknown as Source[];
export const SOURCE_BY_ID = new Map(SOURCES.map((s) => [s.id, s]));

export const DISPUTES = disputesJson as unknown as Dispute[];
export const DISPUTE_BY_ID = new Map(DISPUTES.map((d) => [d.id, d]));

export const TIMELINE = timelineJson as unknown as TimelineItem[];
export const TOUR = tourJson as unknown as TourStep[];
export const QUIZ = quizJson as unknown as QuizQ[];
export const SURVEY_DEFAULT = surveyJson as unknown as Survey;
export const PEOPLE = peopleJson as unknown as Person[];
export const UNVERIFIED = unverifiedJson as unknown as UnverifiedItem[];

/** Resolve a /public asset path so it works under any deploy sub-path. */
export const asset = (path: string) => (/^https?:\/\//.test(path) ? path : `${import.meta.env.BASE_URL}${path}`);
