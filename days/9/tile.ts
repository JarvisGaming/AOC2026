import { Direction } from "../../shared.ts";

export type Tile = {
	connectedDirections: Set<Direction>,
	blockedDirections: Set<Direction>,
	stringRepresentation: string,
	timeToPrint: number,
};

export const Obstruction: Tile = {
	connectedDirections: new Set(),
	blockedDirections: new Set([Direction.Up, Direction.Down, Direction.Left, Direction.Right]),
	stringRepresentation: "#",
	timeToPrint: 0,
};

export const Empty: Tile = {
	connectedDirections: new Set(),
	blockedDirections: new Set(),
	stringRepresentation: ".",
	timeToPrint: 0,
};

export type Trace = Tile;

const VerticalTrace: Trace = {
	connectedDirections: new Set([Direction.Up, Direction.Down]),
	blockedDirections: new Set([Direction.Left, Direction.Right]),
	stringRepresentation: "|",
	timeToPrint: 2,
};

const HorizontalTrace: Trace = {
	connectedDirections: new Set([Direction.Left, Direction.Right]),
	blockedDirections: new Set([Direction.Up, Direction.Down]),
	stringRepresentation: "-",
	timeToPrint: 3,
};

const DownRightTrace: Trace = {
	connectedDirections: new Set([Direction.Down, Direction.Right]),
	blockedDirections: new Set([Direction.Up, Direction.Left]),
	stringRepresentation: "F",
	timeToPrint: 5,
};

const DownLeftTrace: Trace = {
	connectedDirections: new Set([Direction.Down, Direction.Left]),
	blockedDirections: new Set([Direction.Up, Direction.Right]),
	stringRepresentation: "7",
	timeToPrint: 7,
};

const UpRightTrace: Trace = {
	connectedDirections: new Set([Direction.Up, Direction.Right]),
	blockedDirections: new Set([Direction.Down, Direction.Left]),
	stringRepresentation: "L",
	timeToPrint: 11,
};

const UpLeftTrace: Trace = {
	connectedDirections: new Set([Direction.Up, Direction.Left]),
	blockedDirections: new Set([Direction.Down, Direction.Right]),
	stringRepresentation: "J",
	timeToPrint: 13,
};

export function stringToTile(s: string): Tile {
	switch(s){
		case "#": return Obstruction;
		case ".": return Empty;
		case "|": return VerticalTrace;
		case "-": return HorizontalTrace;
		case "F": return DownRightTrace;
		case "7": return DownLeftTrace;
		case "L": return UpRightTrace;
		case "J": return UpLeftTrace;
		default: throw new Error(`Invalid tile found: ${s}`);
	}
}

// These dirs are: pointing to tiles, which face in to this tile
export function directionsToTrace(dirs: Set<Direction>): Trace {
	const candidateTraces = Array.from(ALL_TRACES).filter(trace => {
		const traceFacingDirections = trace.connectedDirections;
		return Array.from(dirs).every(dir => traceFacingDirections.has(dir));
	});

	if (candidateTraces.length === 0) throw new Error(`No trace has connectedDireections: ${dirs}`);
	return candidateTraces[0]!;
}

export const ALL_TRACES = new Set([VerticalTrace, HorizontalTrace, DownRightTrace, DownLeftTrace, UpRightTrace, UpLeftTrace]);