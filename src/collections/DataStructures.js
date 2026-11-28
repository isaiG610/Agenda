// A queue and a stack, both built on a plain array.

export class Queue {
  #elements = [];

  enqueue(element) {
    this.#elements.push(element);
  }

  dequeue() {
    return this.#elements.shift();
  }

  isEmpty() {
    return this.#elements.length === 0;
  }

  get size() {
    return this.#elements.length;
  }
}

export class Stack {
  #elements = [];
  #maxSize;

  constructor(maxSize = 10) {
    this.#maxSize = maxSize;
  }

  push(element) {
    this.#elements.push(element);
    if (this.#elements.length > this.#maxSize) {
      this.#elements.shift();
    }
  }

  toArray() {
    return this.#elements.slice().reverse();
  }

  get size() {
    return this.#elements.length;
  }
}
