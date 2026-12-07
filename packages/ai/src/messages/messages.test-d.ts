import type { ModelMessage, UserModelMessage } from '@ai-sdk/provider-utils';
import { describe, expectTypeOf, it } from 'vitest';
import {
  extractSummary,
  groupMessageExchanges,
  mapToolResults,
  markSummaryMessage,
  splitMessages,
  tokenUsage,
  validateModelMessages,
  type MessageValidationIssue,
  type TokenUsageRecord,
  type TokenUsageSnapshot,
  type TokenUsageTotals,
} from './index';

type EveStoredHistoryMessage =
  | Exclude<ModelMessage, UserModelMessage>
  | (UserModelMessage & { readonly kind: 'user' | 'context.compaction' });

describe('messages helpers type safety', () => {
  it('preserves extended ModelMessage union types across all message helpers', () => {
    const history: readonly EveStoredHistoryMessage[] = [];
    const usage = tokenUsage();

    expectTypeOf(usage.last).toEqualTypeOf<TokenUsageRecord | undefined>();
    expectTypeOf(usage.records).toEqualTypeOf<readonly TokenUsageRecord[]>();
    expectTypeOf(usage.totals).toEqualTypeOf<TokenUsageTotals>();
    expectTypeOf(usage.toJSON()).toEqualTypeOf<TokenUsageSnapshot>();

    const exchanges = groupMessageExchanges(history);
    expectTypeOf(exchanges[0].messages).toEqualTypeOf<
      EveStoredHistoryMessage[]
    >();

    const trimmed = mapToolResults(history, () => undefined);
    expectTypeOf(trimmed).toEqualTypeOf<EveStoredHistoryMessage[]>();

    const split = splitMessages({
      messages: trimmed,
      keepRecentExchanges: 4,
    });
    expectTypeOf(split.system).toEqualTypeOf<EveStoredHistoryMessage[]>();
    expectTypeOf(split.opaque).toEqualTypeOf<EveStoredHistoryMessage[]>();
    expectTypeOf(split.older).toEqualTypeOf<EveStoredHistoryMessage[]>();
    expectTypeOf(split.recent).toEqualTypeOf<EveStoredHistoryMessage[]>();

    const extracted = extractSummary(split.older);
    expectTypeOf(extracted.summary).toEqualTypeOf<
      EveStoredHistoryMessage | undefined
    >();
    expectTypeOf(extracted.messages).toEqualTypeOf<EveStoredHistoryMessage[]>();

    const marked = markSummaryMessage({
      role: 'user',
      kind: 'context.compaction' as const,
      content: 'summary',
    });
    expectTypeOf(marked.kind).toEqualTypeOf<'context.compaction'>();

    const checked = validateModelMessages({ messages: trimmed });
    if (checked.valid) {
      expectTypeOf(checked.messages).toEqualTypeOf<EveStoredHistoryMessage[]>();
      expectTypeOf(checked.issues).toEqualTypeOf<[]>();
    } else {
      expectTypeOf(checked.issues).toEqualTypeOf<
        [MessageValidationIssue, ...MessageValidationIssue[]]
      >();
    }
  });
});
