import { type Point, PointSet } from "../../shared.ts";
import { Direction, getOppositeDirection, ALL_DIRECTIONS } from "./direction.ts";
import { type Tile, type Trace, stringToTile, Empty, ALL_TRACES, Obstruction } from "./tile.ts";

type Rule = (trace: Trace, location: Point) => boolean;

export class Grid {
	board: Tile[][];
	height: number;
	width: number;

	possibleTraces: Set<Trace>[][];
	incompleteLocations: PointSet;

	constructor(input: string[]) {
		this.board = input.map(row => row.split("").map(stringToTile));
		this.height = input.length;
		this.width = input[0]!.length;
		this.possibleTraces = [];
		this.incompleteLocations = new PointSet();

		for (let y = 0; y < this.height; y++) {
			const possibleTracesRow: Set<Tile>[] = [];

			for (let x = 0; x < this.width; x++) {
				const tile = this.getTile({ x, y });

				// If it's already filled in, then there are no possible traces
				if (tile != Empty) possibleTracesRow.push(new Set());


				// Otherwise, suppose we don't know which traces can fit yet (we will eliminate options later)
				else {
					this.incompleteLocations.add({ x, y });
					possibleTracesRow.push(ALL_TRACES);
				}
			}

			this.possibleTraces.push(possibleTracesRow);
		}
	}

	stringifyBoard() {
		return this.board.map(row => row.map(tile => tile.stringRepresentation).join("")).join("\n");
	}

	getTile(location: Point): Tile {
		if (location.y < 0 || location.y >= this.width) return Obstruction;
		if (location.x < 0 || location.x >= this.height) return Obstruction;
		return this.board[location.y]![location.x]!;
	}

	setTile(location: Point, tile: Tile) {
		if (location.y < 0 || location.y >= this.width) throw new Error(`${location} is not within the boundaries of the grid!`);
		if (location.x < 0 || location.x >= this.height) throw new Error(`${location} is not within the boundaries of the grid!`);
		this.board[location.y]![location.x] = tile;
	}

	getPossibleTraces(location: Point): Set<Trace> {
		if (location.y < 0 || location.y >= this.width) return new Set();
		if (location.x < 0 || location.x >= this.height) return new Set();
		return this.possibleTraces[location.y]![location.x]!;
	}

	setPossibleTraces(location: Point, traces: Set<Trace>) {
		if (location.y < 0 || location.y >= this.width) throw new Error(`${location} is not within the boundaries of the grid!`);
		if (location.x < 0 || location.x >= this.height) throw new Error(`${location} is not within the boundaries of the grid!`);
		this.possibleTraces[location.y]![location.x] = traces;
	}

	private walkInDirection(location: Point, direction: Direction): Point {
		switch (direction) {
			case Direction.Up: return { x: location.x, y: location.y - 1 };
			case Direction.Down: return { x: location.x, y: location.y + 1 };
			case Direction.Left: return { x: location.x - 1, y: location.y };
			case Direction.Right: return { x: location.x + 1, y: location.y };
		}
	}

	// For every Rule:
	// true means that the trace is not eliminated
	// false means that the trace is eliminated
	// ie the return value is whether a trace passes a check to stay in

	// Rule: 2 in-connections (if you don't connect them, you'll block something)
	// Rule: only 2 possible out-connections
	// There's also a rule specifying a blank tile has literally only 2 possible exists. which this should also cover

	// If an empty space has 1 legal trace, apply it
	// If an empty space has no legal traces, error (or backtrack)
	private traceOutgoingConnectionsNotBlocked: Rule = (trace, location) => {
		for (const dir of trace.connectedDirections) {
			const observeeLocation = this.walkInDirection(location, dir);
			const observeeTile = this.getTile(observeeLocation);

			// Observee is blocking us
			if (observeeTile.blockedDirections.has(getOppositeDirection(dir))) return false;
		}

		return true;
	};

	private traceNotBlockIncomingConnection: Rule = (trace, location) => {
		for (const dir of ALL_DIRECTIONS) {
			const observeeLocation = this.walkInDirection(location, dir);
			const observeeTile = this.getTile(observeeLocation);

			// Observee is connecting to us + we're blocking it
			if (observeeTile.connectedDirections.has(getOppositeDirection(dir)) &&
				trace.blockedDirections.has(dir)) return false;
		}

		return true;
	};

	// Loop until applying rules across every tile of the board does nothing
	solve(){
		// The moment we apply a rule, we break so we can edit the incomplete locations set
		// But this is slow. At least for the first 2 trivial rules, we should let it run across the entire board first

		let ruleAppliedThisIteration = true;
		while (ruleAppliedThisIteration){
			ruleAppliedThisIteration = false;

			// Copy incompleteLocations to prevent modifying it while we're looping through it
			for (const location of Array.from(this.incompleteLocations)){
				const remainingTraceOptions = this.getPossibleTraces(location);
				if (remainingTraceOptions.size === 0)
					throw new Error(`${JSON.stringify(location)} has no more trace options left!\n${this.stringifyBoard()}`);

				// Solve tile (1 option left)
				else if (remainingTraceOptions.size === 1){
					this.incompleteLocations.delete(location);
					this.setTile(location, Array.from(remainingTraceOptions)[0]!);
					this.setPossibleTraces(location, new Set());
					ruleAppliedThisIteration = true;
					continue;
				}
	
				// Filter traces by rules
				const reducedTraceOptions = new Set(Array.from(remainingTraceOptions).filter(
					trace => this.traceOutgoingConnectionsNotBlocked(trace, location)
				).filter(
					trace => this.traceNotBlockIncomingConnection(trace, location)
				));

				if (reducedTraceOptions.size < remainingTraceOptions.size){
					ruleAppliedThisIteration = true;
					this.setPossibleTraces(location, reducedTraceOptions);
				}
			}
		}
	}

	calculatePrintCost(){
		let cost = 0;
		for (let y = 0; y < this.height; y++){
			for (let x = 0; x < this.width; x++){
				const baseCost = this.getTile({x,y}).timeToPrint;
				const positionFactor = 1 + y + x * 1000;
				cost += baseCost * positionFactor;
			}
		}
		return cost;
	}
}
