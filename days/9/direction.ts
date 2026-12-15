// Change to string to support

import type { Point } from "../../shared.ts";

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

export function walkInDirection(location: Point, direction: Direction): Point {
	switch (direction) {
		case Direction.Up: return { x: location.x, y: location.y - 1 };
		case Direction.Down: return { x: location.x, y: location.y + 1 };
		case Direction.Left: return { x: location.x - 1, y: location.y };
		case Direction.Right: return { x: location.x + 1, y: location.y };
	}
}

export const ALL_DIRECTIONS = [Direction.Up, Direction.Down, Direction.Left, Direction.Right];