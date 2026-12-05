export type GameState = {
  readonly selectedLevelId: string | null;
  readonly isPaused: boolean;
};

export const initialGameState: GameState = {
  selectedLevelId: null,
  isPaused: false,
};
