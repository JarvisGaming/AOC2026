import { readFile, splitFileInputByBlankLines, printResults } from "../../shared.ts";
import { type Point } from "../../shared.ts";

// Model as classes? Then they can return: string representation, facing directions, blocking directions
const Tile = {
	Obstruction: "#",
	DamagedTrace: ".",
	VerticalTrace: "|",
	HorizontalTrace: "-",
	DownRightTrace: "F",
	DownLeftTrace: "7",
	UpRightTrace: "L",
	UpLeftTrace: "J",
} as const;
type Tile = typeof Tile[keyof typeof Tile];

function getFacingDirections(tile: Tile): Set<Direction> {
	switch(tile){
		case Tile.Obstruction: return new Set();
		case Tile.DamagedTrace: return new Set();
		case Tile.VerticalTrace: return new Set([Direction.Up, Direction.Down]);
		case Tile.HorizontalTrace: return new Set([Direction.Left, Direction.Right]);
		case Tile.DownRightTrace: return new Set([Direction.Down, Direction.Right]);
		case Tile.DownLeftTrace: return new Set([Direction.Down, Direction.Left]);
		case Tile.UpRightTrace: return new Set([Direction.Up, Direction.Right]);
		case Tile.UpLeftTrace: return new Set([Direction.Up, Direction.Left]);
	}
}

const Direction = {
	Up: "up",
	Down: "down",
	Left: "left",
	Right: "right",
} as const;
type Direction = typeof Direction[keyof typeof Direction];

function getOppositeDirection(dir: Direction): Direction {
	switch(dir){
		case Direction.Up: return Direction.Down;
		case Direction.Down: return Direction.Up;
		case Direction.Left: return Direction.Right;
		case Direction.Right: return Direction.Left;
	}
}

function moveTowardsDirection(p: Point, dir: Direction): Point {
	switch(dir){
		case Direction.Up: return {x: p.x, y: p.y-1};
		case Direction.Down: return {x: p.x, y: p.y+1};
		case Direction.Left: return {x: p.x-1, y: p.y};
		case Direction.Right: return {x: p.x+1, y: p.y};
	}
}

class Grid {
	board: Tile[][];
	height: number;
	width: number;

	constructor(input: string[]){
		const tiles: Set<string> = new Set(Object.values(Tile));

		for (const row of input){
			for (const cell of row){
				if (tiles.has(cell)) continue;
				else throw new Error(`Cell ${cell} is not a Tile!`);
			}
		}

		this.board = input.map(row => row.split("")) as Tile[][];
		this.height = input.length;
		this.width = input[0]!.length;
	}

	at(p: Point): Tile {
		if (p.y < 0 || p.y >= this.width) return Tile.Obstruction;
		if (p.x < 0 || p.x >= this.height) return Tile.Obstruction;
		return this.board[p.y]![p.x]!;
	}

	set(p: Point, tile: Tile){
		if (p.y < 0 || p.y >= this.width) return false;
		if (p.x < 0 || p.x >= this.height) return false;
		this.board[p.y]![p.x] = tile;
		return true;
	}

	unsolvedPositions(): Set<Point> {
		const positions: Set<Point> = new Set();

		for (let y = 0; y < this.height; y++){
			for (let x = 0; x < this.width; x++){
				if (this.board[y]![x] === Tile.DamagedTrace)
					positions.add({x, y});
			}
		}

		return positions;
	}

	isInConnection(observeeLocation: Point, observerDirection: Direction): boolean {
		const tileLookedAt = this.at(observeeLocation);
		const tileLookedAtFacingDirections = getFacingDirections(tileLookedAt);
		return tileLookedAtFacingDirections.has(getOppositeDirection(observerDirection));
	}

	/** Which cardinal directions relative to the current tile contain traces that link into the current tile. */
	inConnections(observerLocation: Point): Set<Direction> {
		const directions = [Direction.Up, Direction.Down, Direction.Left, Direction.Right];
		return new Set(directions.filter(observerDirection => {
			const observeeLocation = moveTowardsDirection(observerLocation, observerDirection);
			return this.isInConnection(observeeLocation, observerDirection);
		}));
	}

	isPossibleInConnection(observeeLocation: Point, observerDirection: Direction): boolean {
		const tileLookedAt = this.at(observeeLocation);
		return tileLookedAt === Tile.DamagedTrace || this.isInConnection(observeeLocation, observerDirection);
	}

	/** Which cardinal directions relative to the current tile does not block the current tile from linking to it. */
	possibleInConnections(observerLocation: Point): Set<Direction> {
		const directions = [Direction.Up, Direction.Down, Direction.Left, Direction.Right];
		return new Set(directions.filter(observerDirection => {
			const observeeLocation = moveTowardsDirection(observerLocation, observerDirection);
			return this.isPossibleInConnection(observeeLocation, observerDirection);
		}));
	}

	findTraceWithFacingDirections(targetDirections: Set<Direction>): Tile {
		const tiles = Object.values(Tile);
		const tile = tiles.find(tile => {
			const facingDirectionsOfCurrentTile = getFacingDirections(tile);
			return Array.from(targetDirections).every(dir => facingDirectionsOfCurrentTile.has(dir));
		});
		if (tile === undefined) throw new Error(`Trace with facing directions: ${targetDirections} not found!`);
		return tile;
	}

	solvePosition(p: Point): boolean {
		if (this.at(p) != Tile.DamagedTrace) return false;

		// 1. If a . has 2 in-connections, then the tile must connect both traces
		const inConnections = this.inConnections(p);
		if (inConnections.size === 2){
			return this.set(p, this.findTraceWithFacingDirections(inConnections));
		}

		// 2. If a . has 2 possible in-connections, then the tile must connect both tiles
		const possibleInConnections = this.possibleInConnections(p);
		if (possibleInConnections.size === 2){
			return this.set(p, this.findTraceWithFacingDirections(possibleInConnections));
		}

		return false;
	}

	/** Return true if the board has changed this iteration, false otherwise. */
	iterateBoardState(): boolean {
		let boardChanged = false;

		for (let x = 0; x < this.width; x++){
			for (let y = 0; y < this.height; y++){
				if(this.solvePosition({x, y})) boardChanged = true;
			}
		}

		return boardChanged;
	}

	calculatePrintCost(): number {
		let cost = 0;
		const componentCost: Record<Tile, number> = {
			[Tile.Obstruction]: 0,
			[Tile.DamagedTrace]: 0,
			[Tile.VerticalTrace]: 2,
			[Tile.HorizontalTrace]: 3,
			[Tile.DownRightTrace]: 5,
			[Tile.DownLeftTrace]: 7,
			[Tile.UpRightTrace]: 11,
			[Tile.UpLeftTrace]: 13,
		};

		for (let x = 0; x < this.width; x++){
			for (let y = 0; y < this.height; y++){
				const tile = this.at({x, y});
				const tileCost = componentCost[tile] * (1 + y + x * 1000);
				cost += tileCost;
			}
		}

		return cost;
	}
}

function part1(filePath: string){
	const input = readFile(filePath);
	const grids = splitFileInputByBlankLines(input).map(board => new Grid(board));
	const costs: number[] = [];

	// For each tile, generate a set of possible traces that tile could be using reductions
	// If there is only one possible option, apply it
	// If there are 2+ options, skip it
	// If there are 0 options, throw error

	// A trace forces connections in adjacent tiles
	// So "F" forces the right and bottom tiles to have traces that connect to it

	// DEFINITIONS
	// In-connection: Number of adjacent tiles that have traces pointing to the current tile
	// Out-connection: Number of adjacent tiles this trace connects to (always 2)
	// Possible in-connections: Number of adjacent tiles that don't block connection to the current tile
	// Possible out-connections: Number of adjacent tiles that we can potentially connect to from the current tile
	// (Note that possible in-connections === possible out-connections)

	for (const grid of grids){
		while (grid.iterateBoardState());
		costs.push(grid.calculatePrintCost());
	}
	
	return costs;
}

function part2(filePath: string){
	return;
}

printResults(9, true, part1, part2);