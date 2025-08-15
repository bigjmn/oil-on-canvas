'use server';

import { suggestTitle } from '@/ai/flows/suggest-title';

async function imageToDataURI(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }
  const blob = await response.blob();
  const buffer = Buffer.from(await blob.arrayBuffer());
  return `data:${blob.type};base64,${buffer.toString('base64')}`;
}

export async function getAISuggestion(imageUrl: string) {
  try {
    const dataUri = await imageToDataURI(imageUrl);
    const result = await suggestTitle({ paintingDataUri: dataUri });
    return result;
  } catch (error) {
    console.error('Error getting AI suggestion:', error);
    // Provide a user-friendly error message
    return { title: 'The AI is currently pondering other great mysteries. You are on your own!' };
  }
}
