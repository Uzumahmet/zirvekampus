const DOMPurify = require('/home/ubuntu/ideora_review/project/node_modules/isomorphic-dompurify');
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
  const output = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p','img','a','svg','script','circle'],
    ALLOWED_ATTR: ['src','href','target','style','onerror']
  });
  console.log(JSON.stringify({ input: html, output }));
}
