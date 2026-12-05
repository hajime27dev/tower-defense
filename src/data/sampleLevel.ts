import levelData from '@/data/level-01.json';
import { parseLevelConfig } from '@/core/config';

export const sampleLevel = parseLevelConfig(levelData);
