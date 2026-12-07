/**
 * It pisses me off that this question requires linear algebra AGAIN like last year.
 * My previous attempt here kept for posterity. I do not feel like writing a solver.
 */

import { readFile, printResults, type Point } from "../../shared.ts";

const atRe = /^(\S+) is at ([0-9]+),([0-9]+)$/;
const fromRe = /^(\S+) is ([-|+][0-9]+),([-|+][0-9]+) from (\S+)$/;
const betweenRe = /^(\S+) is between (\S+) and (\S+)$/;

const targetSubject1 = "SHOVEL";
const targetSubject2 = "X";

class Instruction {
	subject: string;

	constructor(subject: string){
		this.subject = subject;
	}

	getCoords(_coords: Record<string, Point>): [string, Point] | undefined {
		throw new Error("Can't call getCoords of Instruction, which is an abstract base class");
	}
}

class AtInstruction extends Instruction {
	x: number;
	y: number;

	constructor(subject: string, x: string, y: string){
		super(subject);
		this.x = parseInt(x);
		this.y = parseInt(y);
	}

	override getCoords(_coords: Record<string, Point>): [string, Point] {
		return [this.subject, {x: this.x, y: this.y}];
	}
}

class FromInstruction extends Instruction {
	dx: number;
	dy: number;
	object: string;

	constructor(subject: string, dx: string, dy: string, object: string){
		super(subject);
		this.dx = parseInt(dx);
		this.dy = parseInt(dy);
		this.object = object;
	}

	override getCoords(coords: Record<string, Point>): [string, Point] | undefined {
		// Can also deduce object location
		// Only remove instruction when subject + object have coords (i.e. when getCoords returns non undefined)
		const subjectCoords = coords[this.subject];
		const objectCoords = coords[this.object];

		if (subjectCoords === undefined && objectCoords === undefined) return;
		else if (subjectCoords)
			return [this.object, {x: subjectCoords.x - this.dx, y: subjectCoords.y - this.dy}];
		else if (objectCoords)
			return [this.subject, {x: objectCoords.x + this.dx, y: objectCoords.y + this.dy}];
		else throw new Error(`${this} called when subject + object already have coords`);
	}
}

class BetweenInstruction extends Instruction {
	object1: string;
	object2: string;

	constructor(subject: string, object1: string, object2: string){
		super(subject);
		this.object1 = object1;
		this.object2 = object2;
	}

	override getCoords(coords: Record<string, Point>): [string, Point] | undefined {
		// Can also deduce object location
		// Only remove instruction when subject + object1 + object2 have coords (i.e. when getCoords returns non undefined)

		const subjectCoords = coords[this.subject];
		const objectCoords1 = coords[this.object1];
		const objectCoords2 = coords[this.object2];

		if ([subjectCoords, objectCoords1, objectCoords2].filter(x => x === undefined).length >= 2) return;

		else if (objectCoords1 && objectCoords2) 
			return [this.subject, {x: (objectCoords1.x + objectCoords2.x) / 2, y: (objectCoords1.y + objectCoords2.y) / 2}];

		else if (subjectCoords && objectCoords2){
			const dx = subjectCoords.x - objectCoords2.x;
			const dy = subjectCoords.y - objectCoords2.y;
			return [this.object1, {x: subjectCoords.x + dx, y: subjectCoords.y + dy}];
		}
			
		else if (subjectCoords && objectCoords1){
			const dx = subjectCoords.x - objectCoords1.x;
			const dy = subjectCoords.y - objectCoords1.y;
			return [this.object2, {x: subjectCoords.x + dx, y: subjectCoords.y + dy}];
		}
		else throw new Error(`${this} called when subject + object1 + object2 already have coords`);
	}
}

function solve(filePath: string, targetSubject: string){
	const coords: Record<string, Point> = {};
	const input = readFile(filePath);
	let instructions: Instruction[] = [];

	const subjectObjectNames: Set<string> = new Set();

	for (const line of input){
		/* eslint-disable no-cond-assign */
		let match: RegExpMatchArray | null;

		if (match = line.match(atRe)) {
			instructions.push(new AtInstruction(match[1]!, match[2]!, match[3]!));
			subjectObjectNames.add(match[1]!);
		}

		else if (match = line.match(fromRe)) {
			instructions.push(new FromInstruction(match[1]!, match[2]!, match[3]!, match[4]!));
			subjectObjectNames.add(match[1]!).add(match[4]!);
		}

		else if (match = line.match(betweenRe)) {
			instructions.push(new BetweenInstruction(match[1]!, match[2]!, match[3]!));
			subjectObjectNames.add(match[1]!).add(match[2]!).add(match[3]!);
		}

		else throw new Error(`Instruction can't be parsed: ${line}`);
	}

	if (!subjectObjectNames.has(targetSubject))
		return `targetSubject ${targetSubject} is not in the input file!`;

	while (!(targetSubject in coords)){
		const instructionsSkipped: Instruction[] = [];
		for (const instruction of instructions){
			const result = instruction.getCoords(coords);
			if (result === undefined) instructionsSkipped.push(instruction);
			else {
				const [subject, newCoord] = result;
				coords[subject] = newCoord;
			}
		}
		instructions = instructionsSkipped;
	}

	return JSON.stringify(coords[targetSubject]);
}

function part1(filePath: string){
	return solve(filePath, targetSubject1);
}

function part2(filePath: string){
	// Problem: targetSubject2 is only in the object
	return solve(filePath, targetSubject2);
}

printResults(7, true, part1, part2);