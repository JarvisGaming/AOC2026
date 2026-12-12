// Change to string to support

export const Direction = {
	Up: "up",
	Down: "down",
	Left: "left",
	Right: "right",
} as const;
export type Direction = typeof Direction[keyof typeof Direction];

export function getOppositeDirection(dir: Direction): Direction {
	switch(dir){
		case Direction.Up: return Direction.Down;
		case Direction.Down: return Direction.Up;
		case Direction.Left: return Direction.Right;
		case Direction.Right: return Direction.Left;
	}
}

export const ALL_DIRECTIONS = [Direction.Up, Direction.Down, Direction.Left, Direction.Right];