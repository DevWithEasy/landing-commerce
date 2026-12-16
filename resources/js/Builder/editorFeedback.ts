/** UI-owned messages can switch language while visible; server details remain untouched. */
export type EditorFeedback = string | { en: string; bn: string; detail?: string };

export function editorFeedbackText(feedback: EditorFeedback | null, bn: boolean): string | null {
    if (feedback === null || typeof feedback === 'string') return feedback;
    const message = bn ? feedback.bn : feedback.en;
    return feedback.detail ? `${message}: ${feedback.detail}` : message;
}
