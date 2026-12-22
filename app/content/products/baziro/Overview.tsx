import { PosterButton } from "~/components/PosterButton";
import { SiteLink } from "~/components/SiteLink";
import type { CustomProductOverviewProps } from "../customOverviewPages";
import styles from "./Overview.module.css";

export function BaziroOverview({ product }: CustomProductOverviewProps) {
  return (
    <article className={styles.overview}>
      <div className={styles.hero}>
        <header>
          <h1>
            {product.cardIcon && <img {...product.cardIcon} alt="" />}
            {product.name}
          </h1>
          <p>{product.shortDescription}</p>
          <nav className={styles.links} aria-label={`${product.name} links`}>
            <PosterButton
              href={product.websiteUrl}
              target="_blank"
              tone="primary"
              size="hero"
              raised
            >
              Visit baziro.dev <span aria-hidden="true">↗</span>
            </PosterButton>
            <span className={styles.documents}>
              <SiteLink to={`/products/${product.slug}/support/`}>Support</SiteLink>
              <SiteLink to={`/products/${product.slug}/privacy/`}>Privacy</SiteLink>
            </span>
          </nav>
        </header>
        <img
          className={styles.graph}
          src="/products/baziro/commit-graph.webp"
          width="1440"
          height="960"
          alt="Baziro’s commit graph showing branches and uncommitted edits in two worktrees."
        />
      </div>
      <div className={styles.features}>
        <section>
          <h2>Live history</h2>
          <p>
            Commit from your editor or the terminal. The graph updates automatically, so you can see
            where the new commit lands.
          </p>
        </section>
        <section>
          <h2>Worktree tabs</h2>
          <p>
            Keep a feature open in one tab while you fix a bug in another. Each worktree keeps its
            own uncommitted changes.
          </p>
        </section>
        <section>
          <h2>Line staging</h2>
          <p>
            Changed two things in the same file? Stage the lines for one fix and leave the others
            for your next commit.
          </p>
        </section>
      </div>
    </article>
  );
}
