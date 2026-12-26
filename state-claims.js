// Rows in claims.json hold [estimated claims, mean insurer cost in USD].
// The publisher's 2019 map spells Virginia "Virgina". We use its postal code VA.
// Later top-ten tables only supplement the complete all-jurisdiction series.
const claims=require('./claims.json')
const national={
  2019:[17802,44759.83],
  2021:[17989,49025],
  2024:[22658,69272],
  2025:[28450,65450]
}
const sources={
  2019:'https://www.iii.org/table-chart/top-10-states-by-estimated-number-and-cost-of-dog-bite-claims-2019-1',
  2021:'https://www.iii.org/table-chart/estimated-number-and-cost-of-dog-bite-claims-and-other-dog-related-injuries-2021-state-results',
  2024:'https://www.iii.org/table-chart/top-10-states-by-estimated-number-and-cost-of-dog-bite-claims-2024-1',
  2025:'https://www.iii.org/table-chart/top-10-states-by-estimated-number-and-cost-of-dog-bite-claims-2025-1'
}
const map='https://public.tableau.com/views/DogBitesByState/Dashboard1'
const spotlight='https://www.iii.org/article/spotlight-on-dog-bite-liability'
const count=value=>value.toLocaleString('en-US')
const dollars=value=>'$'+count(Math.round(value))
function compare(cost,base){
  const change=(cost-base)/base*100
  if(Math.abs(change)<0.05)return 'Within 0.1% of'
  return Math.abs(change).toFixed(1)+'% '+(change>0?'above':'below')
}
function stateClaims(name,code){
  const years=Object.keys(claims).filter(y=>claims[y][code]).reverse()
  const latest=years[0]
  const [volume,cost]=claims[latest][code]
  const [usVolume,mean]=national[latest]
  const sourceLinks=years.map(y=>`<a href="${code==='CT'&&y==='2025'?spotlight:sources[y]}">${y} ${y==='2019'?'U.S. totals':'report'}</a>`)
  return `<section class="claims" id="claims" aria-labelledby="claim-heading">
    <h2 id="claim-heading">${name} dog bite claims</h2>
    <p class="claim-intro">In ${latest}, the average cost per claim in ${name} was <strong>${compare(cost,mean)} the U.S. average</strong> of ${dollars(mean)}.</p>
    <div class="claim-rows">${years.map(y=>{
      const [n,avg]=claims[y][code]
      return `<div class="claim-year">
        <strong>${y}</strong>
        <div><span>${n===null?'Unlisted':count(n)}</span>Claims</div>
        <div><span>${dollars(avg)}</span>Avg. cost</div>
        <div><span>${dollars(national[y][1])}</span>U.S. avg.</div>
      </div>`
    }).join('')}</div>
    <p>${volume===null?'The 2025 report lists Connecticut’s average cost but does not break out its claim count.':`${name} accounted for ${(volume/usVolume*100).toFixed(2)}% of the ${count(usVolume)} claims nationwide in ${latest}.`} ${latest!=='2025'?'The 2025 national summary groups '+name+' with other jurisdictions.':''}</p>
    <details><summary>What the figures cover ${require('./icons.json')['chevron-down']}</summary>
      <p>Homeowners liability estimates include dog bites and other dog-related injuries, such as falls. Many bites never lead to a claim. Costs reflect insurer expenses and cannot predict a particular settlement.</p>
      <p>The 2019 map covers all states and D.C. We show a newer year where the cited reports give separate figures. We compare each local average with the nationwide average for that year before rounding to whole dollars.</p>
    </details>
    <div class="claim-sources">Insurance Information Institute and State Farm<div><a href="${map}">2019 state map</a> · ${sourceLinks.join(' · ')}</div></div>
  </section>`
}
module.exports=stateClaims
