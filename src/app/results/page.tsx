import { siteName } from "@/config/constant";
import type { Metadata } from "next";
import { ResultsErrorPage } from "./error-page";

export const metadata: Metadata = {
  title: `投票結果 | ${siteName}`,
};

export default function ResultsIndexPage() {
  return (
    <ResultsErrorPage
      message="投票結果のIDが指定されていません"
      description="履歴から結果を開くか、URLをご確認ください。"
      actionHref="/my-votes"
      actionLabel="投票履歴を見る"
    />
  );
}
