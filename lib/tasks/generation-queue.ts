export interface GenerationQueue {
  enqueueProject(projectId: string): Promise<void>;
  enqueueShot(projectId: string, shotId: string): Promise<void>;
}

class InlineGenerationQueue implements GenerationQueue {
  async enqueueProject() {
    return;
  }

  async enqueueShot() {
    return;
  }
}

// Future BullMQ / Redis integration entry point.
export const generationQueue: GenerationQueue = new InlineGenerationQueue();
