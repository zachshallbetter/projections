//! Content a renderer scrolls sideways inside its frame, which a static image can't scroll to: a data table wider than
//! its card keeps its far columns past the card's edge, the changed cells among them, though nothing runs into the
//! frame's edge and the renderer reports the shape of the card, not of the table. Read from each renderer's frame (an
//! out-of-process frame, attached to for it), so `width::widen` can give the image the width it lacks, or say which
//! columns it hides.

use std::time::Instant;

use anyhow::Result;
use serde_json::{Value, json};

use super::{Browser, paint, width};

/// How much wider than it shows a scrolling box must be, CSS px, to count: more than a scrollbar's rounding.
const OVERFLOW: f64 = 1.0;

/// What the renderers' frames scroll sideways: the most any of them hides past a scrolling box's edge, CSS px, and the
/// headings of the columns hidden there, in order.
#[derive(Clone, Debug, Default, PartialEq)]
pub(super) struct Scrolled {
    pub hidden: f64,
    pub columns: Vec<String>,
}

/// In a renderer's document: each box that scrolls sideways (not the document itself, whose overflow runs into the
/// frame's edge, where `width::measure` sees it), as `[hidden width, [headings past its edge]]`.
fn script() -> String {
    format!(
        "JSON.stringify([...document.querySelectorAll('body *')] \
           .filter(box => box.clientWidth > 0 && box.scrollWidth - box.clientWidth > {OVERFLOW} \
             && ['auto', 'scroll'].includes(getComputedStyle(box).overflowX)) \
           .map(box => {{ \
             const bounds = box.getBoundingClientRect(); \
             const scale = box.offsetWidth > 0 ? bounds.width / box.offsetWidth : 1; \
             const left = bounds.left + box.clientLeft * scale; \
             const right = left + box.clientWidth * scale; \
             const tolerance = {OVERFLOW} * scale; \
             const headings = [...box.querySelectorAll('[role=\"columnheader\"], thead th')] \
               .filter(heading => {{ \
                 const edges = heading.getBoundingClientRect(); \
                 return edges.left < left - tolerance || edges.right > right + tolerance; \
               }}) \
               .map(heading => heading.textContent.trim()).filter(Boolean); \
             return [box.scrollWidth - box.clientWidth, headings]; \
           }}))"
    )
}

/// What the renderers' frames on the page whose session is `session` scroll sideways, or `None` when none does. A frame
/// that can't be read (it went away as its renderer reloaded) is passed over.
fn scrolled(browser: &mut Browser, session: &str, deadline: Instant) -> Result<Option<Scrolled>> {
    let mut found = Scrolled::default();
    for target in paint::frames(browser, session, deadline)? {
        let Ok(attached) = browser.call(
            "Target.attachToTarget",
            json!({"targetId": target, "flatten": true}),
            None,
            deadline,
        ) else {
            continue;
        };
        let Some(frame) = attached["sessionId"].as_str().map(str::to_owned) else {
            continue;
        };
        let read = browser.call(
            "Runtime.evaluate",
            json!({"expression": script(), "returnByValue": true}),
            Some(&frame),
            deadline,
        );
        let _ = browser.call("Target.detachFromTarget", json!({"sessionId": frame}), None, deadline);
        if let Ok(read) = read {
            add(&mut found, &read["result"]["value"]);
        }
    }
    Ok((found.hidden > 0.0).then_some(found))
}

/// Adds what one frame scrolls (`script`'s JSON) to `found`: the most hidden, and every hidden heading once.
fn add(found: &mut Scrolled, value: &Value) {
    let boxes: Vec<(f64, Vec<String>)> = value.as_str().and_then(|text| serde_json::from_str(text).ok()).unwrap_or_default();
    for (hidden, headings) in boxes {
        found.hidden = found.hidden.max(hidden);
        for heading in headings {
            if !found.columns.contains(&heading) {
                found.columns.push(heading);
            }
        }
    }
}

/// What a page's renderers scroll sideways, as it was captured, and how many panes across each need that much more width.
pub(super) struct Sideways {
    scrolled: Scrolled,
    across: f64,
}

impl Sideways {
    /// The page width that shows the scrolled content whole, when the page is `given` wide.
    pub fn whole(&self, given: u32) -> f64 {
        f64::from(given) + self.across * self.scrolled.hidden
    }
}

/// What the page whose session is `session` scrolls sideways, read before measuring opens it again, or `None`.
pub(super) fn sideways(browser: &mut Browser, session: &str, deadline: Instant) -> Result<Option<Sideways>> {
    let Some(scrolled) = scrolled(browser, session, deadline)? else {
        return Ok(None);
    };
    let across = panes_across(browser, session, deadline);
    Ok(Some(Sideways { scrolled, across }))
}

/// How many panes the page has side by side, each of which needs the width a renderer scrolls: two when its two frames
/// are side by side, else one (a single pane, stacked panes, swipe's layers). One when the page can't say.
fn panes_across(browser: &mut Browser, session: &str, deadline: Instant) -> f64 {
    match width::frames(browser, session, deadline).as_deref() {
        Ok([first, second]) if (first[0] - second[0]).abs() > 1.0 => 2.0,
        _ => 1.0,
    }
}

/// A warning's parenthesis naming what a scrolling box hides, or nothing when none does.
pub(super) fn hiding(sideways: Option<&Sideways>) -> String {
    sideways
        .map(|sideways| format!(" ({})", describe(&sideways.scrolled)))
        .unwrap_or_default()
}

/// How a warning names what is scrolled out of sight: its columns, or else how wide it is.
fn describe(scrolled: &Scrolled) -> String {
    match scrolled.columns.as_slice() {
        [] => format!("a box in it scrolls sideways, hiding {} px of its content", scrolled.hidden.round()),
        [column] => format!("a table in it scrolls sideways, hiding its {column} column"),
        columns => format!("a table in it scrolls sideways, hiding its {} columns", columns.join(", ")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_probe_names_columns_outside_both_edges_of_the_scrolled_viewport() {
        use crate::browser::{self, LaunchOptions, Pool, Sandbox, Transport};
        use std::sync::{Arc, atomic::AtomicBool};
        use std::time::Duration;

        let executable = match browser::find(None) {
            Ok(executable) => executable,
            Err(error) => {
                assert!(std::env::var_os("CI").is_none(), "{error}");
                eprintln!("skipping: {error}");
                return;
            }
        };
        let pool = Pool::single_use();
        let timeout = Duration::from_secs(60);
        let mut browser = pool
            .take(LaunchOptions {
                executable: &executable,
                transport: Transport::default(),
                width: 800,
                height: 600,
                scale: 1.0,
                sandbox: Sandbox::from_environment(),
                startup: timeout,
                cancel: Arc::new(AtomicBool::new(false)),
            })
            .unwrap();
        let deadline = Instant::now() + timeout;
        let page = browser.open_page(deadline).unwrap();
        let session = page.session.clone();
        let html = r#"<div id="box" style="width:200px;overflow-x:auto;border:5px solid;transform:scale(.75);transform-origin:left">
          <div style="display:flex;width:400px">
            <div role="columnheader" style="width:100px">A</div>
            <div role="columnheader" style="width:100px">B</div>
            <div role="columnheader" style="width:100px">C</div>
            <div role="columnheader" style="width:100px">D</div>
          </div>
        </div>"#;
        browser
            .call(
                "Runtime.evaluate",
                json!({"expression": format!("document.body.innerHTML = {}", json!(html))}),
                Some(&session),
                deadline,
            )
            .unwrap();
        for (offset, hidden) in [(0, ["C", "D"]), (100, ["A", "D"]), (200, ["A", "B"])] {
            let expression = format!("document.getElementById('box').scrollLeft = {offset}; {}", script());
            let response = browser
                .call(
                    "Runtime.evaluate",
                    json!({"expression": expression, "returnByValue": true}),
                    Some(&session),
                    deadline,
                )
                .unwrap();
            let mut found = Scrolled::default();
            add(&mut found, &response["result"]["value"]);
            assert_eq!(
                found,
                Scrolled {
                    hidden: 200.0,
                    columns: hidden.map(str::to_owned).to_vec()
                },
                "{offset}"
            );
        }
        let _ = pool.give(browser, page);
    }

    /// Each frame's boxes add their widest overflow and every hidden heading once, in order; what a frame couldn't
    /// say adds nothing.
    #[test]
    fn frames_add_their_widest_overflow_and_each_hidden_heading_once() {
        let mut found = Scrolled::default();
        add(&mut found, &json!(r#"[[640, ["Modified", "Runs after"]], [120, []]]"#));
        add(&mut found, &json!(r#"[[300, ["Runs after", "Registered in"]]]"#));
        add(&mut found, &json!("not JSON"));
        add(&mut found, &Value::Null);
        assert_eq!(
            found,
            Scrolled {
                hidden: 640.0,
                columns: vec!["Modified".to_owned(), "Runs after".to_owned(), "Registered in".to_owned()],
            }
        );
        assert_eq!(
            describe(&found),
            "a table in it scrolls sideways, hiding its Modified, Runs after, Registered in columns"
        );
        assert_eq!(
            describe(&Scrolled {
                hidden: 80.4,
                columns: vec![]
            }),
            "a box in it scrolls sideways, hiding 80 px of its content"
        );
    }
}
