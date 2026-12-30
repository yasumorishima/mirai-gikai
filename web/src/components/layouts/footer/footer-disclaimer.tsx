import { siteConfig } from "@/config/site.config";
import { Phrased } from "@/lib/phrase/phrased";

/**
 * 非公式運営時の免責表示。
 * 本家サービスとの混同を防ぐため、FORK_GUIDELINES で表示が required とされている文言。
 * 運営者の立場（議員・会派等の利益相反）を開示する場合は siteConfig.operator.disclosure に設定する。
 * 文節で折り返すためにサーバーで描き、クライアントのフッターには描いたものを渡す。
 * @see FORK_GUIDELINES.md 5. 免責文言の表示
 */
export function FooterDisclaimer() {
  return (
    <div className="break-inside-avoid mt-1 mb-3 flex flex-col gap-1 text-center text-[0.6875rem]">
      <p>
        <Phrased text="このサービスは政党チームみらいが運営しているものではありません" />
      </p>
      {siteConfig.operator.disclosure && (
        <p>
          <Phrased text={siteConfig.operator.disclosure} />
        </p>
      )}
    </div>
  );
}
