import { describe, expect, it } from "vitest";
import { gmailRows } from "../../../src/shared/placeholders/render";
import { sanitizeHtml } from "../../../src/shared/sanitize/sanitize";
import { oldBodies } from "../../fixtures/oldBodies";

describe("gmailRows (D42): each paragraph is a Gmail line", () => {
  it.each([
    ["one row", "<p>Driver: A</p>", "<div>Driver: A</div>"],
    [
      "rows, then a blank row, then rows",
      "<p>a</p><p>b</p><p></p><p>c</p>",
      "<div>a</div><div>b</div><div><br></div><div>c</div>",
    ],
    [
      "attributes stay as they are",
      '<p dir="rtl" style="text-align: center">x</p><p style="color: red"></p>',
      '<div dir="rtl" style="text-align: center">x</div><div style="color: red"><br></div>',
    ],
    [
      "inline elements, links and line breaks stay",
      '<p><b>Load</b> <a href="https://example.com" rel="noopener noreferrer" target="_blank">x</a><br>y</p>',
      '<div><b>Load</b> <a href="https://example.com" rel="noopener noreferrer" target="_blank">x</a><br>y</div>',
    ],
    [
      "a paragraph inside a list item, a cell and a quote",
      "<ul><li><p>a</p></li></ul><table><tbody><tr><td><p>b</p></td></tr></tbody></table><blockquote><p>c</p></blockquote>",
      "<ul><li><div>a</div></li></ul><table><tbody><tr><td><div>b</div></td></tr></tbody></table><blockquote><div>c</div></blockquote>",
    ],
    [
      "headings, an empty heading, images and rules",
      '<h2>T</h2><h3></h3><img alt="" src="https://example.com/a.png"><hr>',
      '<h2>T</h2><h3><br></h3><img alt="" src="https://example.com/a.png"><hr>',
    ],
    [
      "pre, param and picture are other elements",
      "<pre>p</pre><param><picture></picture>",
      "<pre>p</pre><param><picture></picture>",
    ],
    [
      "a div row stays",
      "<div>a</div><div><br></div>",
      "<div>a</div><div><br></div>",
    ],
    [
      "text that reads like a tag stays text",
      "<p>&lt;/p&gt;&lt;p&gt;</p>",
      "<div>&lt;/p&gt;&lt;p&gt;</div>",
    ],
    ["no paragraph", "plain", "plain"],
  ])("%s", (_, html, out) => {
    expect(gmailRows(html)).toBe(out);
  });

  it("renames only the p element of sanitized hostile input; no tag or attribute is added", () => {
    const hostile = [
      '<p title="</p><script>alert(1)</script>">a</p>',
      '<p style="x:</p><img src=x onerror=alert(1)>">b</p>',
      "<P>upper</P>",
      "<pre>c</pre><param name=x><picture><source></picture>",
      '<p onclick="x()">d</p>',
      '<p><a href="https://example.com" title="</p><p x>">l</a></p>',
    ].map((html) => sanitizeHtml(html).html);
    for (const html of hostile) {
      const out = gmailRows(html);
      expect(out).not.toMatch(/<p[ >]|<\/p>|<script|onerror|onclick/);
      expect(sameExceptRows(out, html)).toBe(true);
    }
  });

  it("a P in upper case is not a canonical tag and is left alone", () => {
    expect(gmailRows("<P>a</P>")).toBe("<P>a</P>");
  });

  it("every body an earlier build could store changes only in its p tags and blank row breaks", () => {
    const bodies = oldBodies();
    expect(bodies.length).toBeGreaterThan(80);
    for (const html of bodies)
      expect(sameExceptRows(gmailRows(html), html)).toBe(true);
  });
});

const ROW_TAGS = /<\/?(?:p|div)(?: [^>]*)?>|<br>/g;

/** Output equals input once p and div tags and `<br>` are removed, and every p tag became a div tag. */
function sameExceptRows(out: string, html: string): boolean {
  const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
  return (
    out.replace(ROW_TAGS, "") === html.replace(ROW_TAGS, "") &&
    count(out, /<div[ >]/g) ===
      count(html, /<div[ >]/g) + count(html, /<p[ >]/g) &&
    count(out, /<\/div>/g) === count(html, /<\/div>/g) + count(html, /<\/p>/g)
  );
}
