export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const GAME_SCENE_KEYS = {
  boot: 'BootScene',
  preload: 'PreloadScene',
  mainMenu: 'MainMenuScene',
  game: 'GameScene',
  ui: 'UIScene',
  levelSelect: 'LevelSelectScene',
  victory: 'VictoryScene',
  defeat: 'DefeatScene',
} as const;

export const TILE_SIZE = 80;
export const GRID_COLUMNS = 16;
export const GRID_ROWS = 9;
export const HUD_HEIGHT = 116;
