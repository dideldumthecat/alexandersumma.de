import type { Lang } from '../routes';
import { de, type Copy } from './de';
import { en } from './en';

export const copy: Record<Lang, Copy> = { de, en };
