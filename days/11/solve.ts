import { readFile, printResults } from "../../shared.ts";

class Range {
	low: number;
	high: number;

	constructor(n1: number, n2: number){
		this.low = Math.min(n1, n2);
		this.high = Math.max(n1, n2);
	}

	length(): number {
		return this.high - this.low + 1;
	}

	contains(n: number): boolean {
		return this.low <= n && n <= this.high;
	}

	canCombine(that: Range){
		return (this.low <= that.low && this.high >= that.low - 1) || 
			(that.low <= this.low && that.high >= this.low - 1);
	}

	/**
	 * Requires that the ranges are overlapping
	 */
	combine(that: Range): Range {
		return new Range(
			Math.min(this.low, that.low),
			Math.max(this.high, that.high)
		);
	}

	pruneMeetCondition(n: number, comparatorSign: string): Range[]{
		if (comparatorSign === "<"){
			if (this.high < n) return [];
			if (this.contains(n)) return [
				new Range(n, this.high)
			];
			return [this];
		}
		if (comparatorSign === ">"){
			if (this.low > n) return [];
			if (this.contains(n)) return [
				new Range(this.low, n)
			];
			return [this];
		}
		throw new Error(`Invalid comparatorSign: ${comparatorSign}`);
	}

	keepMeetCondition(n: number, comparatorSign: string): Range[]{
		if (comparatorSign === "<"){
			if (this.high < n) return [this];
			if (this.contains(n-1)) return [
				new Range(this.low, n-1)
			];
			return [];
		}
		if (comparatorSign === ">"){
			if (this.low > n) return [this];
			if (this.contains(n+1)) return [
				new Range(n+1, this.high)
			];
			return [];
		}
		throw new Error(`Invalid comparatorSign: ${comparatorSign}`);
	}
}

class Instruction {
	private expression: string;
	private expressionValue: number;

	private condition: string | undefined;
	private comparatorSign: string | undefined;
	private conditionValue: number | undefined;

	private matchesCondition: ((acc: number) => boolean) | undefined;

	forwardApply: (acc: number) => number;
	reverseApplyRange: (r: Range) => Range[];
	toString: () => string;

	constructor(instruction: string){
		this.toString = () => instruction;

		const conditionalInstructionRe = /^acc = (.+) if (.+)$/;
		const instructionRe = /^acc = (.+)$/;

		const additionExpressionRe = /^acc \+ (.+)$/;
		const subtractionExpressionRe = /^(.+) - acc$/;
		const conditionRe = /^acc ([<>]) (.+)$/;

		let matches: RegExpMatchArray | null | undefined;

		/* eslint-disable no-cond-assign */
		if (matches = instruction.match(conditionalInstructionRe)){
			this.expression = matches[1]!;
			this.condition = matches[2]!;
		}
		else if (matches = instruction.match(instructionRe)){
			this.expression = matches[1]!;
		}
		else {
			throw new Error(`Instruction "${instruction}" can't be matched!`);
		}

		if (matches = this.condition?.match(conditionRe)){
			this.comparatorSign = matches[1]!;
			this.conditionValue = parseInt(matches[2]!);
			this.matchesCondition = (acc) => {
				return (this.comparatorSign === "<" && (acc < this.conditionValue!)) || 
					(this.comparatorSign === ">" && (acc > this.conditionValue!));
			};
		}

		// For each instruction:
		// If it has no condition, reverse apply it to all possible values
		// If it has a condition:
		//     Reverse apply it to all possible values. Reject all values that fail the condition.
		//	   Do nothing to all possible values. Reject all values that meet the condition.
		const handleConditionalReverse = (appliedRange: Range, outputRange: Range) => {
			if (this.condition != undefined){
				const unappliedRange = outputRange;

				const ranges1 = appliedRange.keepMeetCondition(this.conditionValue!, this.comparatorSign!);
				const ranges2 = unappliedRange.pruneMeetCondition(this.conditionValue!, this.comparatorSign!);

				const newRanges: Range[] = [];
				return newRanges.concat(ranges1).concat(ranges2);
			}
			else {
				return [appliedRange];
			}
		};

		if (matches = this.expression.match(additionExpressionRe)){
			this.expressionValue = parseInt(matches[1]!);

			this.forwardApply = (acc) => {
				if (!this.matchesCondition || (this.matchesCondition && this.matchesCondition(acc))) return acc + this.expressionValue;
				else return acc;
			};

			this.reverseApplyRange = (r) => {
				const appliedRange = new Range(
					r.low - this.expressionValue,
					r.high - this.expressionValue
				);
				return handleConditionalReverse(appliedRange, r);
			};
		}
		else if (matches = this.expression.match(subtractionExpressionRe)){
			this.expressionValue = parseInt(matches[1]!);

			this.forwardApply = (acc) => {
				if (!this.matchesCondition || (this.matchesCondition && this.matchesCondition(acc))) return this.expressionValue - acc;
				else return acc;
			};

			this.reverseApplyRange = (r) => {
				const appliedRange = new Range(
					this.expressionValue - r.low,
					this.expressionValue - r.high
				);
				return handleConditionalReverse(appliedRange, r);
			};
		}
		else {
			throw new Error(`Instruction "${instruction}" can't be matched!`);
		}
	}
}

function parseInstructions(filePath: string): [Instruction[], number] {
	const input = readFile(filePath);
	const acc = parseInt(input[0]!);
	const instructions = input.slice(1).map(s => new Instruction(s));
	return [ instructions, acc ];
}

function part1(filePath: string){
	const [ instructions, startingAcc ] = parseInstructions(filePath);
	return instructions.reduce((acc, instruction) => instruction.forwardApply(acc), startingAcc);
}

function part2(filePath: string){
	const [ instructions, endingAcc ] = parseInstructions(filePath);
	let outputRanges = [new Range(endingAcc, endingAcc)];

	// Every iteration, try combine all ranges to save space (interval combining algorithm; sort then combine one by one)
	for (const instruction of instructions.reverse()){
		// Backprop one step
		outputRanges = outputRanges.flatMap(instruction.reverseApplyRange);

		// Interval combining algorithm
		outputRanges.sort((r1, r2) => r1.low - r2.low);

		let parentRange = null;
		const inputRanges: Range[] = [];
		for (const childRange of outputRanges){
			if (!parentRange) parentRange = childRange;
			else if (parentRange.canCombine(childRange)) {
				parentRange = parentRange.combine(childRange);
			}
			else {
				inputRanges.push(parentRange);
				parentRange = childRange;
			}
		}
		inputRanges.push(parentRange!);	

		outputRanges = inputRanges;
	}

	return outputRanges.map(r => r.length()).reduce((acc, cur) => acc + cur);
}

printResults(11, true, part1, part2);