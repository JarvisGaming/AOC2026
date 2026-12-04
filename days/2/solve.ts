import { readFile, printResults } from "../../shared.ts";

const WAYPOINTS = ["r", "o", "y", "g", "b", "v"];
const DISTANCE_MAXIMIZING_WAYPOINT_PRIORITY = ["r", "v", "b", "g", "y", "o"];
const WAYPOINT_TO_DISTANCE_MAP = constructWaypointToDistanceMap();

function constructWaypointToDistanceMap(): Record<string, Record<string, number>>{
	const waypointToDistanceMap: Record<string, Record<string, number>> = {};

	for (const [startingWaypointIndex, startingWaypoint] of WAYPOINTS.entries()){
		const waypointDistanceMap: Record<string, number> = {};

		for (let distance = 1; distance <= WAYPOINTS.length; distance++){
			const destinationWaypointIndex = (startingWaypointIndex + distance) % WAYPOINTS.length;
			const destinationWaypoint = WAYPOINTS[destinationWaypointIndex]!;
			waypointDistanceMap[destinationWaypoint] = distance;
		}

		waypointToDistanceMap[startingWaypoint] = waypointDistanceMap;
	}

	return waypointToDistanceMap;
}

function part1Impl(program: string){
	let totalDistanceTravelled = 0;
	let currentWaypoint = WAYPOINTS[0]!;

	for (const targetWaypoint of program){
		totalDistanceTravelled += WAYPOINT_TO_DISTANCE_MAP[currentWaypoint]![targetWaypoint]!;
		currentWaypoint = targetWaypoint;
	}

	return totalDistanceTravelled;
}

function part2Impl(program: string){
	// Observation:
	// To maximize distance, you first spam the same color as the one you're on, then the one before you, then the one before you...

	let totalDistanceTravelled = 0;
	let currentWaypoint = WAYPOINTS[0]!;

	const programWaypointCounts: Record<string, number> = {};
	for (const waypoint of program){
		programWaypointCounts[waypoint] = (programWaypointCounts[waypoint] ?? 0) + 1;
	}

	for (const targetWaypoint of DISTANCE_MAXIMIZING_WAYPOINT_PRIORITY){
		const numSameColorWaypoints = programWaypointCounts[targetWaypoint]!;

		// Move to that waypoint
		const distanceToNewColor = WAYPOINT_TO_DISTANCE_MAP[currentWaypoint]![targetWaypoint]!;

		totalDistanceTravelled +=
			((numSameColorWaypoints >= 1) ? distanceToNewColor : 0)  // Move to that waypoint
			+ ((numSameColorWaypoints >= 2) ? (numSameColorWaypoints - 1) * WAYPOINTS.length : 0);  // Then movement to same color is distance waypoints.length
		
		if (numSameColorWaypoints >= 1) currentWaypoint = targetWaypoint;
	}

	return totalDistanceTravelled;
}

function solve(filePath: string, partImpl: (program: string) => number){
	const programs = readFile(filePath);
	return programs.map(partImpl);
}

function part1(filePath: string){ return solve(filePath, part1Impl); }
function part2(filePath: string){ return solve(filePath, part2Impl); }

printResults(2, false, part1, part2);