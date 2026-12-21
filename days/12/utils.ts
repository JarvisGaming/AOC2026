import { MinPriorityQueue } from "@datastructures-js/priority-queue";
import { assert } from "node:console";
import { Direction, PointSet, type Point, ALL_DIRECTIONS, walkInDirection } from "../../shared.ts";

const EMPTY = ".";

export type RoomName = string;
type RoomConnectivity = {
	undirectedDistanceMap: UndirectedDistanceMap;
	nonBlockedEntryPointsByDirection: Record<Direction, PointSet>;
};
class UndirectedDistanceMap {
	map: Record<string, number> = {};
	separator = "//";

	private convertToKey(location1: Point, location2: Point) {
		return JSON.stringify(location1) + this.separator + JSON.stringify(location2);
	}

	private convertFromKey(s: string): [Point, Point] {
		const [location1, location2] = s.split(this.separator);
		return [JSON.parse(location1!), JSON.parse(location2!)];
	}

	// The map is direction agnostic, since all the edges of the grid are undirected
	add(location1: Point, location2: Point, stepCount: number) {
		this.map[this.convertToKey(location1, location2)] = stepCount;
	}

	// To save memory we don't store the same location pair twice both ways,
	// so we need to fetch both ways
	get(location1: Point, location2: Point): number | undefined {
		return this.map[this.convertToKey(location1, location2)] ?? this.map[this.convertToKey(location2, location1)];
	}

	// Return iterator
	*[Symbol.iterator](): Generator<[[Point, Point], number], void, unknown> {
		for (const [key, distance] of Object.entries(this.map)) {
			yield [this.convertFromKey(key), distance];
		}
	}
}
export class Room {
	recursive: string[];
	mundane: string[];
	baseSideLength: number;

	// Index i refers to the number of recursions
	// Index 0 refers to unexpanded, mundane grids
	// Each iteration solves for RoomConnectivity 1 recursion level deeper
	roomConnectivityByRecursionDepth: RoomConnectivity[];


	// Only responsible for constructing the non-recursive layers
	constructor(recursive: string[], mundane: string[]) {
		this.recursive = recursive;
		this.mundane = mundane;

		this.baseSideLength = this.recursive.length;
		assert(this.baseSideLength % 2 === 1);

		const midPoint = (this.baseSideLength - 1) / 2;
		const entryLocationsByDirection: Record<Direction, Point> = {
			[Direction.Left]: { x: 0, y: midPoint },
			[Direction.Right]: { x: this.baseSideLength - 1, y: midPoint },
			[Direction.Up]: { x: midPoint, y: 0 },
			[Direction.Down]: { x: midPoint, y: this.baseSideLength - 1 },
		};

		const undirectedDistanceMap = new UndirectedDistanceMap();
		const nonBlockedEntryPoints: Record<Direction, PointSet> = {
			[Direction.Up]: new PointSet(),
			[Direction.Down]: new PointSet(),
			[Direction.Left]: new PointSet(),
			[Direction.Right]: new PointSet(),
		};

		const directionLocationPairs = Object.entries(entryLocationsByDirection) as [Direction, Point][];
		for (let i = 0; i < directionLocationPairs.length; i++) {
			for (let j = i + 1; j < directionLocationPairs.length; j++) {
				const [startingDir, startingLocation] = directionLocationPairs[i]!;
				const [endingDir, endingLocation] = directionLocationPairs[j]!;

				const distance = this.bfs(startingLocation, endingLocation);
				if (distance) {
					undirectedDistanceMap.add(startingLocation, endingLocation, distance);
					nonBlockedEntryPoints[startingDir].add(startingLocation);
					nonBlockedEntryPoints[endingDir].add(endingLocation);
				}
			}
		}

		this.roomConnectivityByRecursionDepth = [];
		this.roomConnectivityByRecursionDepth[0] = {
			undirectedDistanceMap,
			nonBlockedEntryPointsByDirection: nonBlockedEntryPoints,
		};
	}

	solveRecursiveLayer(rooms: Record<RoomName, Room>, recursionDepth: number) {
		// 1. Construct entryLocationsByDirection
		const entryLocationsByDirection: Record<Direction, PointSet> = {
			[Direction.Up]: new PointSet(),
			[Direction.Down]: new PointSet(),
			[Direction.Left]: new PointSet(),
			[Direction.Right]: new PointSet(),
		};;

		const topRowCoords = [...Array(this.baseSideLength).keys()].map(x => {
			return { x, y: 0 };
		});
		const bottomRowCoords = [...Array(this.baseSideLength).keys()].map(x => {
			return { x, y: this.baseSideLength - 1 };
		});
		const leftColCoords = [...Array(this.baseSideLength).keys()].map(y => {
			return { x: 0, y };
		});
		const rightColCoords = [...Array(this.baseSideLength).keys()].map(y => {
			return { x: this.baseSideLength - 1, y };
		});

		const groups: [Direction, Point[]][] = [
			[Direction.Up, topRowCoords],
			[Direction.Down, bottomRowCoords],
			[Direction.Left, leftColCoords],
			[Direction.Right, rightColCoords]
		];

		// For the outer edges of the recursed grid, scan through all baseSideLength elements of the previous recursive layer,
		// and collect all of the pruned entry points from the previous iteration
		for (const [dir, coords] of groups) {
			for (const locationOfRoomInOuterLevel of coords) {
				const roomName = this.getRecursive(locationOfRoomInOuterLevel);
				const room = rooms[roomName!];
				if (!room) throw new Error(`Room name not found: ${roomName}`);

				// We read the connectivity one layer down
				const roomConnectivity = room!.roomConnectivityByRecursionDepth[recursionDepth - 1]!;
				const nonBlockedEntryPointsFacingOut = roomConnectivity.nonBlockedEntryPointsByDirection[dir];

				// Need to apply offset to entry point locations.
				// At recursion level 1, the board is 25x25 (baseSideLength**2 x baseSideLength**2), the recursion factor is baseSideLength
				// The adjustment should be on 1 coord only!!!
				// Then the entry points are on the outskirts of the 25x25 board
				const adjustedEntryPoints = Array.from(nonBlockedEntryPointsFacingOut).map(entryPoint => {
					return this.scaleUpEntryPointCoordsForHigherLevel(locationOfRoomInOuterLevel, entryPoint, recursionDepth);
				});
				entryLocationsByDirection[dir] = entryLocationsByDirection[dir].union(new PointSet(adjustedEntryPoints));
			}
		}


		// 2. Construct distanceMap
		// 3. Construct nonBlockedEntryPoints
		const undirectedDistanceMap = new UndirectedDistanceMap();
		const nonBlockedEntryPoints: Record<Direction, PointSet> = {
			[Direction.Up]: new PointSet(),
			[Direction.Down]: new PointSet(),
			[Direction.Left]: new PointSet(),
			[Direction.Right]: new PointSet(),
		};

		const directionLocationPairs: [Direction, Point][] = [];
		for (const dir of ALL_DIRECTIONS) {
			const a: [Direction, Point][] = Array.from(entryLocationsByDirection[dir]).map(location => [dir, location]);
			directionLocationPairs.push(...a);
		}

		for (let i = 0; i < directionLocationPairs.length; i++) {
			for (let j = i + 1; j < directionLocationPairs.length; j++) {
				const [startingDir, startingLocation] = directionLocationPairs[i]!;
				const [endingDir, endingLocation] = directionLocationPairs[j]!;

				const distance = this.aStar(startingLocation, endingLocation, rooms, recursionDepth);
				if (distance) {
					undirectedDistanceMap.add(startingLocation, endingLocation, distance);
					nonBlockedEntryPoints[startingDir].add(startingLocation);
					nonBlockedEntryPoints[endingDir].add(endingLocation);
				}
			}
		}

		// Add RoomConnectivity
		this.roomConnectivityByRecursionDepth[recursionDepth] = {
			undirectedDistanceMap,
			nonBlockedEntryPointsByDirection: nonBlockedEntryPoints,
		};
	}

	scaleUpEntryPointCoordsForHigherLevel(locationOfRoomInOuterLevel: Point, locationOfEntryPointInRoom: Point, recursionDepth: number): Point {
		const outerLevelTileSideLength = this.baseSideLength ** recursionDepth;
		const offsetX = locationOfRoomInOuterLevel.x * outerLevelTileSideLength;
		const offsetY = locationOfRoomInOuterLevel.y * outerLevelTileSideLength;
		return {
			x: offsetX + locationOfEntryPointInRoom.x,
			y: offsetY + locationOfEntryPointInRoom.y,
		};
	}

	private getMundane(location: Point): string | null {
		if (location.x < 0 || location.x >= this.baseSideLength) return null;
		if (location.y < 0 || location.y >= this.baseSideLength) return null;
		return this.mundane[location.y]![location.x]!;
	}

	private getRecursive(location: Point): string | null {
		if (location.x < 0 || location.x >= this.baseSideLength) return null;
		if (location.y < 0 || location.y >= this.baseSideLength) return null;
		return this.recursive[location.y]![location.x]!;
	}

	/**
	 * Returns the shortest step count from the starting to ending location.
	 * The step from the previous room into the starting location is included.
	 */
	private bfs(startingLocation: Point, endingLocation: Point): number | null {
		const visited: PointSet = new PointSet();
		let currentIteration: Point[] = [startingLocation];

		let numSteps = 0;
		while (currentIteration.length > 0) {
			const nextIteration: Point[] = [];

			for (const location of currentIteration) {
				if (location.x === endingLocation.x && location.y === endingLocation.y)
					return numSteps;

				// Walk in all valid directions
				const validNewLocations = ALL_DIRECTIONS.map(dir => walkInDirection(location, dir))
					.filter(newLocation => !visited.has(newLocation))
					.filter(newLocation => this.getMundane(newLocation) === EMPTY);

				nextIteration.push(...validNewLocations);
				visited.add(location);
			}

			currentIteration = nextIteration;
			numSteps++;
		}

		return null;
	}

	// Manhattan distance
	private calculateAStarHeuristicCost(loc1: Point, loc2: Point) {
		return Math.abs(loc1.x - loc2.x) + Math.abs(loc1.y - loc2.y);
	}

	private locationsAreEqual(loc1: Point, loc2: Point) {
		return loc1.x === loc2.x && loc1.y === loc2.y;
	}

	private aStar(startingLocation: Point, endingLocation: Point, rooms: Record<RoomName, Room>, recursionDepth: number): number | null {
		// Use Manhattan as the heuristic
		type StepInfo = {
			location: Point;
			pathCost: number;
			totalCost: number;
		};
		const queue = new MinPriorityQueue<StepInfo>(a => a.totalCost);
		queue.enqueue({
			location: startingLocation,
			pathCost: 0,
			totalCost: this.calculateAStarHeuristicCost(startingLocation, endingLocation),
		});

		// Stringified location -> min path cost to reach here
		const minPathCosts: Record<string, number> = {};
		minPathCosts[JSON.stringify(startingLocation)] = 0;

		// Edges
		// Go through all 5x5 tiles, determine the room type for each
		// Get the edges of each room type, scale them up according to room coords
		// Mapping from Point -> possible edges (so Point -> PointSet)
		// Stringified location -> ending location of edges which start from the stringified location + distance
		const edges: Record<string, [Point, number][]> = {};

		for (let y = 0; y < this.baseSideLength; y++) {
			for (let x = 0; x < this.baseSideLength; x++) {
				const roomLocation = { x, y };
				const roomName = this.getRecursive(roomLocation)!;
				const room = rooms[roomName]!;

				const roomUndirectedDistanceMap = room.roomConnectivityByRecursionDepth[recursionDepth - 1]!.undirectedDistanceMap;
				for (const edge of roomUndirectedDistanceMap) {
					const [[node1, node2], distance] = edge;

					const scaledNode1 = this.scaleUpEntryPointCoordsForHigherLevel(roomLocation, node1, recursionDepth);
					const scaledNode2 = this.scaleUpEntryPointCoordsForHigherLevel(roomLocation, node2, recursionDepth);

					if (!(JSON.stringify(scaledNode1) in edges)) edges[JSON.stringify(scaledNode1)] = [];
					edges[JSON.stringify(scaledNode1)]!.push([scaledNode2, distance]);

					if (!(JSON.stringify(scaledNode2) in edges)) edges[JSON.stringify(scaledNode2)] = [];
					edges[JSON.stringify(scaledNode2)]!.push([scaledNode1, distance]);
				}
			}
		}

		// Note on traversing (write a function to traverse an edge):
		// The starting location at the very start doesn't count as a step
		// When moving to the end of an edge, you are still 1 step off from entering another room. So you need to count 1 extra step, then move to the entrance of the next room (use nonBlockedEntryPointsByDirection of lower level, search in the PointSets to find the direction to step in)
		// Therefore, for the two locations representing the connecting entraces of two adjacent tiles,
		// they are different directions of traversal (e.g. going throught the entrance from R->L vs L->R)
		while (queue.size() > 0) {
			const currentStepInfo = queue.dequeue()!;

			// We reached the end state (need to check if cheapest)
			if (this.locationsAreEqual(currentStepInfo.location, endingLocation))
				return currentStepInfo.totalCost; // The heuristic cost is 0, so it's fine


			// Check visited to see whether we have the cheaper PATH cost
			const originalPathCost = minPathCosts[JSON.stringify(currentStepInfo.location)];
			if (originalPathCost && currentStepInfo.pathCost >= originalPathCost) continue;
			minPathCosts[JSON.stringify(currentStepInfo.location)] = currentStepInfo.pathCost;

			// Traverse all possible edges in the current location
			// Are these edges guaranteed to lead to clear entrances? NO! (?)
			const traversableEdges = edges[JSON.stringify(currentStepInfo.location)];
			if (!traversableEdges) continue;

			const newStepInfos = traversableEdges.flatMap(edge => {
				// Traverse the edge
				// Take an additional step (check if you can even do it)
				// Return the updated step info
				const [edgeEndLocation, distance] = edge;
				let newPathCost = currentStepInfo.pathCost + distance;

				// If we already reached the end, then we don't need to take a step into another room
				if (this.locationsAreEqual(edgeEndLocation, endingLocation))
					return [{
						location: edgeEndLocation,
						pathCost: newPathCost,
						totalCost: newPathCost + this.calculateAStarHeuristicCost(edgeEndLocation, endingLocation),
					}];

				// If there is another edge starting from an adjacent position, that means the tile we're on connects to a non-pruned entrance on an adjacent tile
				// This works since the way the boards are constructed, two entraces of the same tile can't be adjacent to each other
				const possibleStepDirections = ALL_DIRECTIONS.filter(dir => {
					const loc = walkInDirection(edgeEndLocation, dir);
					return edges[JSON.stringify(loc)];
				});

				// Dead end
				if (possibleStepDirections.length === 0) return [];
				if (possibleStepDirections.length > 1) {
					console.log({ edgeEndLocation, possibleStepDirections });
					throw new Error("There are more than 1 possibleStepDirections, which should be impossible");
				}

				// Not a dead end
				const stepDirection = possibleStepDirections[0]!;
				const newLocation = walkInDirection(edgeEndLocation, stepDirection);
				newPathCost++;

				return [{
					location: newLocation,
					pathCost: newPathCost,
					totalCost: newPathCost + this.calculateAStarHeuristicCost(newLocation, endingLocation),
				}];
			});

			for (const stepInfo of newStepInfos)
				queue.enqueue(stepInfo);
		}

		return null;
	}
}
