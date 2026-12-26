// Insurance Information Institute and State Farm, homeowners liability series.
// [year, claim count, total cost in millions of US dollars]
const history=[
 [2021,17989,881.9],[2022,17597,1136],[2023,19062,1116],
 [2024,22658,1569.6],[2025,28450,1862.1]
]
const latest=history.at(-1)
const number=n=>n.toLocaleString('en-US')
const source='https://www.iii.org/article/spotlight-on-dog-bite-liability'
const summary=(arrow)=>`<section class="wrap section snapshot">
<h2>Dog bites in the U.S.</h2>
<div class="numbers">
<div><strong><small>Nearly</small> 1 in 5</strong><p>people bitten by a dog need medical attention, according to the CDC.</p></div>
<div><strong>${number(latest[1])}</strong><p>U.S. homeowners insurance claims involved dog bites or other dog injuries in ${latest[0]}.</p></div>
<div><strong>$${(latest[2]/1000).toFixed(2)} billion</strong><p>in total costs to homeowners insurers for those claims in ${latest[0]}.</p></div>
</div><div class="more-data"><a href="/guides/dog-bite-statistics">See the data and sources ${arrow}</a><a href="/guides/dog-bite-risk-by-breed">Does breed predict bite risk? ${arrow}</a></div></section>`
function series(metric){
 const max=Math.max(...history.map(r=>r[metric]))
 return history.map(row=>`<div class="year"><span>${row[0]}</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="${row[metric]*100/max}" height="10" fill="currentColor"/></svg><strong>${metric===1?number(row[1]):'$'+row[2].toLocaleString('en-US',{minimumFractionDigits:1})+'M'}</strong></div>`).join('')
}
const chart=`<figure class="trend"><figcaption>U.S. homeowners insurance claims for dog-related injuries</figcaption>
<fieldset><legend>Compare years from 2021 to 2025</legend>
<div class="metric"><label><input type="radio" name="measure" value="claims" checked><span>Claim count</span></label><label><input type="radio" name="measure" value="cost"><span>Total cost</span></label></div>
<div class="bars count">${series(1)}</div><div class="bars cost">${series(2)}</div></fieldset>
<small>Includes bites and other dog-related injuries. Costs are in millions of dollars for each year, without adjusting for inflation.</small>
<a href="${source}">Insurance Information Institute and State Farm</a></figure>`
module.exports={summary,chart}
