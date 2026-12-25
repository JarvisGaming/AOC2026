import { readFile, printResults, type Point, type PointDelta, PointSet } from "../../shared.ts";

function parseGraph(filePath: string) {
	const connections: Record<number, Set<number>> = {};

	const lines = readFile(filePath);
	for (const line of lines) {
		const [nodeIDString, connectedNodesString] = line.split("-");
		const nodeID = parseInt(nodeIDString!);
		const connectedNodes = new Set(connectedNodesString!.split(",").map(x => parseInt(x)));

		connections[nodeID] = (connections[nodeID] ?? new Set()).union(connectedNodes);
		for (const connectedNodeID of connectedNodes) {
			connections[connectedNodeID] = (connections[connectedNodeID] ?? new Set()).add(nodeID);
		}
	}
	return connections;
}

function bfs(startingNodeID: number, connections: Record<number, Set<number>>, numSteps: number): Set<number>{
	let visited: Set<number> = new Set([startingNodeID]);
	let nodesToProcessThisIteration: Set<number> = new Set([startingNodeID]);
	
	for (let i = 1; i <= numSteps; i++){
		let nodesReachedThisIteration: Set<number> = new Set();
		for (const nodeID of nodesToProcessThisIteration){
			nodesReachedThisIteration = nodesReachedThisIteration.union(connections[nodeID]!);
		}

		nodesReachedThisIteration = nodesReachedThisIteration.difference(visited);
		visited = visited.union(nodesReachedThisIteration);
		nodesToProcessThisIteration = nodesReachedThisIteration;
	}

	return nodesToProcessThisIteration;
}

function part1(filePath: string){
	// The grid is a square
	// There are 1681 lights (41^2)

	// X: The "center" of the grid is the node with the most edges to it
	// Try: The "center" is the node with the furthest minimum distance from any corner?
	
	// Since we have the size of the board, we know the shortest distance between the center
	// and all corners is 41 - 1 = 40 steps

	// Walk from each corner, find all node IDs that are 40 steps away from that corner
	// Using the sets of node IDs found by the four walks, take their intersection
	// There should only be 1 valid node given the problem constraints

	// Corners:
	// [ '392', Set(2) { 1164, 1172 } ],
	// [ '703', Set(2) { 1468, 244 } ],
	// [ '863', Set(2) { 494, 1568 } ],
	// [ '1301', Set(2) { 1562, 233 } ],

	// Node ID -> connected node IDs
	const connections: Record<number, Set<number>> = parseGraph(filePath);
	const cornerNodeIDs = Object.entries(connections)
		.sort(([_1, set1], [_2, set2]) => set1.size - set2.size)  // By ascending order of edges
		.slice(0, 4)
		.map(([id, _set]) => parseInt(id));

	const numSteps = Math.sqrt(Object.entries(connections).length) - 1;

	const reachedNodes: Set<number>[] = cornerNodeIDs.map(id => bfs(id, connections, numSteps));
	const commonReachedNodes = reachedNodes.reduce((acc, cur) => acc.intersection(cur), Array.from(reachedNodes)[0]!);

	if (commonReachedNodes.size != 1) return `No unique center found: ${commonReachedNodes}`;
	return Array.from(commonReachedNodes);
}

function distanceToNode(fromID: number, toID: number, connections: Record<number, Set<number>>){
	let visited: Set<number> = new Set([fromID]);
	let nodesToProcessThisIteration: Set<number> = new Set([fromID]);
	
	let distance = 0;
	while (!nodesToProcessThisIteration.has(toID)){
		let nodesReachedThisIteration: Set<number> = new Set();
		for (const nodeID of nodesToProcessThisIteration){
			nodesReachedThisIteration = nodesReachedThisIteration.union(connections[nodeID]!);
		}

		nodesReachedThisIteration = nodesReachedThisIteration.difference(visited);
		visited = visited.union(nodesReachedThisIteration);
		nodesToProcessThisIteration = nodesReachedThisIteration;

		distance++;
	}

	return distance;
}

function part2(filePath: string){
	// !!! This does not always produce a unique solution!
	// I got 10 possible coords on my input file, then brute forced it on the website
	// WIP but I'm actually too lazy to do: Use the second method outlined in the comments (refactoring will also come later)

	// Directly connected lights are all the same distance apart, 
	// and the wires neatly form squares with lights at the corners

	// Assume: Connected lighthouses are unit distance apart

	// Given the 3 coordinates determine:
	// Rotation
	// Flipping

	// Use part 1 (we have the ID for the center). The center is invariant to rotation + flipping
	// Also recall the grid is 40 x 40

	// Try:
	// Find the distance of node 2026 to node 1, 2, 3
	// With the distances d1, d2, d3:
	// Generate all possible coordinates exactly d1 steps from node 1, d2 steps from node 2, d3 steps from node 3
	// Find the common coordinate(s)
	// Pray that there is only 1 coordinate

	// Otherwise:
	// Generate the entire square grid.
	// Find The shortest path between two non-diagonal corners, have that be one edge of the board
	// From that edge, it's adjacent nodes have only 1 neighbor we haven't reached. Fill in the next row / col
	// Repeat until entire board is filled. The board may have an incorrect rotation / flip
	// Try all combinations of rotation + flip to see which combination matches the given coordinates
	// Then find the coords of the desired node

	// Node ID -> connected node IDs
	const connections: Record<number, Set<number>> = parseGraph(filePath);

	// Set this based on input size?
	const INPUT_SIZE_CUTOFF = 10;
	const WANT_TO_FIND_ID = Object.keys(connections).length <= INPUT_SIZE_CUTOFF ? 7 : 2026;
	const GIVEN_COORDINATES: Record<number, Point> = Object.keys(connections).length <= INPUT_SIZE_CUTOFF ?
		{
			1: { x: 11, y: 20 },
			2: { x: 10, y: 22 },
			3: { x: 12, y: 20 },
		} :
		{
			1: { x: 47, y: 30 },
			2: { x: 29, y: 59 },
			3: { x: 56, y: 35 },
		};

	const distances: Record<number, number> = {};
	for (const id in GIVEN_COORDINATES){
		distances[parseInt(id)] = distanceToNode(parseInt(id), WANT_TO_FIND_ID, connections);
	}

	// Then generate all coords from a given point taking X steps
	// Iterate theough valid combos of dx, dy
	// Constraints: abs(dx) + abs(dy) = numSteps
	const uniqueEndingCoords: PointSet[] = [];

	for (const [id, distance] of Object.entries(distances)){
		const startingCoords = GIVEN_COORDINATES[parseInt(id)]!;
		const endingCoords: PointSet = new PointSet();

		const validDeltasInPosDirection: PointDelta[] = [];
		for (let i = 0; i <= distance; i++) validDeltasInPosDirection.push({dx: i, dy: distance - i});

		const validDeltasInAllDirections = validDeltasInPosDirection.flatMap(({dx, dy}) => [
			{dx, dy}, {dx, dy: -dy}, {dx: -dx, dy}, {dx: -dx, dy: -dy}
		]);

		for (const {dx, dy} of validDeltasInAllDirections){
			const endingCoord = {x: startingCoords.x + dx, y: startingCoords.y + dy};
			endingCoords.add(endingCoord);
		}

		uniqueEndingCoords.push(endingCoords);
	}

	const final: Point[] = uniqueEndingCoords
		.reduce((acc, cur) => acc.intersection(cur), uniqueEndingCoords.at(0)!)
		.toArray();

	if (final.length > 1) return `${final.length} coords found: ${final.map(x => JSON.stringify(x))}`;
	if (final.length == 0) return "No coord found!";
	return JSON.stringify(final.at(0));
}

printResults(6, true, part1, part2);