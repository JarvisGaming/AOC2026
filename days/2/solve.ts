import readFile from "../../shared.ts";

const waypoints = ["r", "o", "y", "g", "b", "v"];
const distanceMaximizingWaypointPriority = ["r", "v", "b", "g", "y", "o"];
const waypointToDistanceMap = constructWaypointToDistanceMap();

function constructWaypointToDistanceMap(): Record<string, Record<string, number>>{
	const waypointToDistanceMap: Record<string, Record<string, number>> = {};

	for (const [startingWaypointIndex, startingWaypoint] of waypoints.entries()){
		const waypointDistanceMap: Record<string, number> = {};

		for (let distance = 1; distance <= waypoints.length; distance++){
			const destinationWaypointIndex = (startingWaypointIndex + distance) % waypoints.length;
			const destinationWaypoint = waypoints[destinationWaypointIndex]!;
			waypointDistanceMap[destinationWaypoint] = distance;
		}

		waypointToDistanceMap[startingWaypoint] = waypointDistanceMap;
	}

	return waypointToDistanceMap;
}

function part1(filePath: string){
	const output: number[] = [];
	const programs = readFile(filePath);

	for (const program of programs){
		let totalDistanceTravelled = 0;
		let currentWaypoint = waypoints[0]!;

		for (const targetWaypoint of program){
			totalDistanceTravelled += waypointToDistanceMap[currentWaypoint]![targetWaypoint]!;
			currentWaypoint = targetWaypoint;
		}

		output.push(totalDistanceTravelled);
	}

	return output;
}

function part2(filePath: string){
	// Observation:
	// To maximize distance, you first spam the same color as the on you're on, then the one before you, then the one before you...

	const output: number[] = [];
	const programs = readFile(filePath);

	for (const program of programs){
		let totalDistanceTravelled = 0;
		let currentWaypoint = waypoints[0]!;

		const programWaypointCounts: Record<string, number> = {};
		for (const waypoint of program){
			programWaypointCounts[waypoint] = (programWaypointCounts[waypoint] ?? 0) + 1;
		}

		for (const targetWaypoint of distanceMaximizingWaypointPriority){
			const numSameColorWaypoints = programWaypointCounts[targetWaypoint]!;

			// Move to that waypoint
			const distanceToNewColor = waypointToDistanceMap[currentWaypoint]![targetWaypoint]!;

			totalDistanceTravelled +=
				((numSameColorWaypoints >= 1) ? distanceToNewColor : 0)  // Move to that waypoint
				+ ((numSameColorWaypoints >= 2) ? (numSameColorWaypoints - 1) * waypoints.length : 0);  // Then movement to same color is distance 6
			
			if (numSameColorWaypoints >= 1) currentWaypoint = targetWaypoint;
		}

		output.push(totalDistanceTravelled);
	}

	return output;
}

console.log(`Part 1 (sample): ${part1("days/2/sample1.txt")}`);
console.log(`Part 1 (actual): ${part1("days/2/input.txt")}`);

console.log(`Part 2 (sample): ${part2("days/2/sample2.txt")}`);
console.log(`Part 2 (actual): ${part2("days/2/input.txt")}`);