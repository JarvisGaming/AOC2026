import { type Point, PointSet } from "../../shared.ts";
import { Direction, getOppositeDirection, ALL_DIRECTIONS, walkInDirection } from "../../shared.ts";
import { type Tile, type Trace, stringToTile, Empty, ALL_TRACES, Obstruction, directionsToTrace } from "./tile.ts";

// For every Rule:
// true means that the trace is not eliminated
// false means that the trace is eliminated
// ie the return value is whether a trace passes a check to stay in
type Rule = (trace: Trace, observerLocation: Point) => boolean;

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

	setTrace(location: Point, trace: Trace) {
		if (location.y < 0 || location.y >= this.width) throw new Error(`${location} is not within the boundaries of the grid!`);
		if (location.x < 0 || location.x >= this.height) throw new Error(`${location} is not within the boundaries of the grid!`);

		this.board[location.y]![location.x] = trace;
		this.incompleteLocations.delete(location);
		this.setPossibleTraces(location, new Set());
	}

	/**
	 * @param possibleTracesCache If a narrower set of possible traces is already computed, it can be reapplied to that tile directly
	 */
	removeTrace(location: Point, possibleTracesCache?: Set<Trace>){
		if (location.y < 0 || location.y >= this.width) throw new Error(`${location} is not within the boundaries of the grid!`);
		if (location.x < 0 || location.x >= this.height) throw new Error(`${location} is not within the boundaries of the grid!`);

		this.board[location.y]![location.x] = Empty;
		this.incompleteLocations.add(location);
		this.setPossibleTraces(location, possibleTracesCache ?? ALL_TRACES);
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

	private getDirectionsWhereObserveeTracePointingToHere(location: Point): Set<Direction>{
		const dirs: Set<Direction> = new Set();

		for (const dir of ALL_DIRECTIONS) {
			const observeeLocation = walkInDirection(location, dir);
			const observeeTile = this.getTile(observeeLocation);
			if (observeeTile.connectedDirections.has(getOppositeDirection(dir)))
				dirs.add(dir);
		}

		return dirs;
	}

	private traceOutgoingConnectionsNotBlocked: Rule = (trace, observerLocation) => {
		for (const dir of trace.connectedDirections) {
			const observeeLocation = walkInDirection(observerLocation, dir);
			const observeeTile = this.getTile(observeeLocation);

			// Observee is blocking us
			if (observeeTile.blockedDirections.has(getOppositeDirection(dir))) return false;
		}

		return true;
	};

	private traceNotBlockIncomingConnection: Rule = (trace, observerLocation) => {
		for (const dir of ALL_DIRECTIONS) {
			const observeeLocation = walkInDirection(observerLocation, dir);
			const observeeTile = this.getTile(observeeLocation);

			// Observee is connecting to us + we're blocking it
			if (observeeTile.connectedDirections.has(getOppositeDirection(dir)) &&
				trace.blockedDirections.has(dir)) return false;
		}

		return true;
	};

	// Then apply 2-step proof by contradiction rule
	// 1. Assume tile
	// 2. If this forces another tile with 2 in-connections:
	//    Check if filling in that tile forms a closed loop. if it does, FAIL
	// 3. If any conditions above fail, PASS
	private traceDoesntForceClosedLoop: Rule = (trace, observerLocation) => {
		// Get the locations, tiles of out-connections from current pos
		const observeeLocations = Array.from(trace.connectedDirections).map(dir => walkInDirection(observerLocation, dir));

		// Assume current trace is correct
		const originalTraces: [Point, Set<Trace>][] = [];
		originalTraces.push([observerLocation, this.getPossibleTraces(observerLocation)]);
		this.setTrace(observerLocation, trace);

		// Check whether those tiles have only 2 in-connections (1 possible choice)
		// So apply the 2 filtering rules
		let isAnotherTraceForced = false;
		for (const observeeLocation of observeeLocations){
			const observeeTile = this.getTile(observeeLocation);
			const dirs = this.getDirectionsWhereObserveeTracePointingToHere(observeeLocation);

			if (observeeTile === Empty && dirs.size === 2){
				isAnotherTraceForced = true;
				originalTraces.push([observeeLocation, this.getPossibleTraces(observeeLocation)]);
				this.setTrace(observeeLocation, directionsToTrace(dirs));
			}
		}

		// If 1+ of those tiles have 2 in-connections:
		let isClosedLoop = false;
		if (isAnotherTraceForced){
			const startingLocation = observerLocation;
			let currentLocation = startingLocation;

			const visited: PointSet = new PointSet();
			let previouslyWalkedTowardsDirection: Direction | null = null;

			// Check for closed loop (start from observerLocation)
			while (true){
				visited.add(currentLocation);
				const currentTile = this.getTile(currentLocation);
				const nextDirection = Array.from(currentTile.connectedDirections)
					.filter(dir => previouslyWalkedTowardsDirection ? 
						dir != getOppositeDirection(previouslyWalkedTowardsDirection) : 
						true)
					.at(0);

				// If closed loop, FAIL. Otherwise if we reach a dead end then just exit the loop
				if (nextDirection === undefined) break;

				const nextLocation = walkInDirection(currentLocation, nextDirection);
				if (nextLocation.x === startingLocation.x && nextLocation.y === startingLocation.y){
					isClosedLoop = true;
					break;
				}

				previouslyWalkedTowardsDirection = nextDirection;
				currentLocation = nextLocation;
			}
		}

		// Undo placed traces
		originalTraces.forEach(([location, possibleTraces]) => this.removeTrace(location, possibleTraces));

		return !isClosedLoop;
	};

	solve(part2: boolean){
		let ruleAppliedThisIteration = true;

		// Loop until applying rules across every tile of the board does nothing
		while (ruleAppliedThisIteration){
			ruleAppliedThisIteration = false;

			// Copy incompleteLocations to prevent modifying it while we're looping through it
			for (const location of Array.from(this.incompleteLocations)){
				const remainingTraceOptions = this.getPossibleTraces(location);
				if (remainingTraceOptions.size === 0)
					throw new Error(`${JSON.stringify(location)} has no more trace options left!\n${this.stringifyBoard()}`);

				// Solve tile (1 option left)
				else if (remainingTraceOptions.size === 1){
					this.setTrace(location, Array.from(remainingTraceOptions)[0]!);
					ruleAppliedThisIteration = true;
					continue;
				}
	
				// Filter traces by rules
				const reducedTraceOptions = new Set(
					Array.from(remainingTraceOptions).filter(
						trace => this.traceOutgoingConnectionsNotBlocked(trace, location)
					).filter(
						trace => this.traceNotBlockIncomingConnection(trace, location)
					).filter(
						trace => part2 ? this.traceDoesntForceClosedLoop(trace, location) : trace
					)
				);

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
