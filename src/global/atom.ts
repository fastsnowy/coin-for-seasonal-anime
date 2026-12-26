import { atom } from "jotai";
import { atomFamily, atomWithReset } from "jotai/utils";

export const atomBetAnimeWorkId = atomWithReset<number[]>([]);

// { work_id: 1, title: "title", amount: 0 }
export const atomBetAnimeWork = atomFamily((id: number) =>
  atomWithReset<{ work_id: number; title: string; amount: number }>({
    work_id: id,
    title: "",
    amount: 0,
  }),
);

export const atomSelectWorkCount = atom((get) => {
  const betCoin = get(atomBetAnimeWorkId);
  return betCoin.length;
});

export const atomTotalCoinValue = atom((get) => {
  const betWorks = get(atomBetAnimeWorkId);
  const totalCoin = betWorks.reduce((acc, id) => {
    const { amount } = get(atomBetAnimeWork(id));
    return acc + amount;
  }, 0);
  return totalCoin;
});

// [ {annict_id: 1, total_coin_value: 100}, {annict_id: 2, total_coin_value: 200} ]
export const atomBetCoinValue = atom((get) => {
  const betWorks = get(atomBetAnimeWorkId);
  const betCoinValue = betWorks
    .map((id) => {
      const { amount, title } = get(atomBetAnimeWork(id));
      return amount > 0
        ? {
            annict_id: id,
            title: title,
            coin_value: amount,
          }
        : null;
    })
    .filter((item) => item !== null); // Remove entries with total_coin_value of 0
  return betCoinValue;
});

export const atomSetBetAmount = atom(
  null,
  (
    get,
    set,
    payload: { id: number; title: string; amount: number },
  ) => {
    const { id, title, amount } = payload;
    const ids = get(atomBetAnimeWorkId);

    if (amount > 0) {
      set(atomBetAnimeWork(id), {
        work_id: id,
        title,
        amount,
      });
      if (!ids.includes(id)) {
        set(atomBetAnimeWorkId, [...ids, id]);
      }
      return;
    }

    set(atomBetAnimeWork(id), {
      work_id: id,
      title: "",
      amount: 0,
    });
    if (ids.includes(id)) {
      set(
        atomBetAnimeWorkId,
        ids.filter((workId) => workId !== id),
      );
    }
  },
);

type SavedVote = {
  voteId: string;
  items: { annict_id: number; title: string; coin_value: number }[];
};

const atomSavedVoteValue = atom<SavedVote | null>(null);

/** 表示中のシーズンに投票済みの内容。未投票なら null */
export const atomSavedVote = atom((get) => get(atomSavedVoteValue));

/** 投票済みの内容を入力欄へ反映する。すでに入力された作品はそのまま残す */
export const atomLoadSavedVote = atom(null, (get, set, vote: SavedVote) => {
  const draftIds = get(atomBetAnimeWorkId);
  set(atomSavedVoteValue, vote);
  for (const { annict_id, title, coin_value } of vote.items) {
    if (!draftIds.includes(annict_id)) {
      set(atomSetBetAmount, { id: annict_id, title, amount: coin_value });
    }
  }
});

const atomClearDraft = atom(null, (get, set) => {
  for (const id of get(atomBetAnimeWorkId)) {
    set(atomSetBetAmount, { id, title: "", amount: 0 });
  }
});

/** 入力を投票済みの内容に戻す。未投票なら空にする */
export const atomRestoreSavedVote = atom(null, (get, set) => {
  const saved = get(atomSavedVoteValue);
  set(atomClearDraft);
  if (saved) set(atomLoadSavedVote, saved);
});

export const atomClearVote = atom(null, (_get, set) => {
  set(atomSavedVoteValue, null);
  set(atomClearDraft);
});

export const atomHasUnsavedVote = atom((get) => {
  const draft = get(atomBetCoinValue);
  const savedItems = get(atomSavedVoteValue)?.items ?? [];
  const savedCoins = new Map(savedItems.map((item) => [item.annict_id, item.coin_value]));
  return (
    draft.length !== savedCoins.size ||
    draft.some((item) => savedCoins.get(item.annict_id) !== item.coin_value)
  );
});
