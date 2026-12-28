// La Bible fermée, posée sur l'onglet : couverture prune, croix et filets dorés, tranche dorée, ruban.
// La couverture est une image à part : elle s'ouvre comme une vraie (seuls « transform » et « opacity » changent).
export function BibleFermee({ refCouv, refCorps }) {
  return (
    <span class="bf" aria-hidden="true">
      <span class="bf__halo" />
      <span class="bf__corps" ref={refCorps}>
        <span class="bf__ruban" /><span class="bf__dos" /><span class="bf__tranche" /><span class="bf__pied" /><span class="bf__page" />
        <img class="bf__couv" ref={refCouv} src="/assets/bible/couverture.webp" width="590" height="865" alt="" decoding="async" />
      </span>
    </span>
  );
}
