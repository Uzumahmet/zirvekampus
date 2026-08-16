const DOMPurify = require('/home/ubuntu/ideora_review/project/node_modules/isomorphic-dompurify');
const ALLOWED_TAGS = [
  'p','br','hr','div','span','blockquote','pre','code','h1','h2','h3','h4','h5','h6',
  'strong','b','em','i','u','s','del','ins','mark','sub','sup','ul','ol','li',
  'img','figure','figcaption','a','table','thead','tbody','tfoot','tr','th','td','caption','colgroup','col'
];
const ALLOWED_ATTR = ['class','id','style','title','dir','lang','href','target','rel','src','alt','width','height','loading','decoding','colspan','rowspan','scope','start','type','cite','span'];
const inputs = [
  '<script>alert(1)</script><p>Hello</p>',
  '<img src="x" onerror="alert(1)">',
  '<a href="javascript:alert(1)" target="_blank">link</a>',
  '<p style="background-image:url(javascript:alert(1));color:red">text</p>',
  '<svg><script>alert(1)</script><circle /></svg>',
  '<img src="data:text/html,<script>alert(1)</script>">',
  '<a href="https://example.com" target="_blank">safe</a>'
];
for (const html of inputs) {
  const output = DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR });
  console.log(JSON.stringify({ input: html, output }));
}
