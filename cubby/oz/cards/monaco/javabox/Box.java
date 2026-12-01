// Box.java — the AWT half of the java box (OzBox.java says the whole road; read it first). Loaded only after the hooks are laid.
//   One record per boxed window: his Window (every field kept), its JRootPane (moved), the LightweightFrameWrapper that now holds the root
//   pane, and the pixels the JDK paints into. All Swing work happens on the EDT; the port's threads only read pixels under the paint lock.
package ozbox;

import java.awt.AWTEvent;
import java.awt.Component;
import java.awt.Dialog;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Insets;
import java.awt.KeyboardFocusManager;
import java.awt.Rectangle;
import java.awt.SecondaryLoop;
import java.awt.Toolkit;
import java.awt.Window;
import java.awt.dnd.DragGestureEvent;
import java.awt.dnd.DragGestureListener;
import java.awt.dnd.DragGestureRecognizer;
import java.awt.dnd.DragSource;
import java.awt.dnd.DropTarget;
import java.awt.dnd.InvalidDnDOperationException;
import java.awt.event.ComponentAdapter;
import java.awt.event.ComponentEvent;
import java.awt.event.KeyEvent;
import java.awt.event.MouseEvent;
import java.awt.event.WindowEvent;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

import javax.swing.JComponent;
import javax.swing.JOptionPane;
import javax.swing.JRootPane;
import javax.swing.RootPaneContainer;
import javax.swing.SwingUtilities;

import jdk.swing.interop.DragSourceContextWrapper;
import jdk.swing.interop.LightweightContentWrapper;
import jdk.swing.interop.LightweightFrameWrapper;

final class Box {
  static final double SCALE = Double.parseDouble(System.getProperty("oz.box.scale", "2"));   // the page asks for crisp pixels on a Retina screen
  static final Object LOCK = new Object();            // the version: bumped on any change, the page's long poll waits on it
  static long ver = 1;
  static int nextId = 1;
  static final Map<Window, Rec> recs = new ConcurrentHashMap<>();
  static final List<Rec> order = new ArrayList<>();   // back to front, the page draws in this order
  static Field VISIBLE;

  static void bump() { synchronized (LOCK) { ver++; LOCK.notifyAll(); } }

  // ── one boxed window ──
  static final class Rec extends LightweightContentWrapper {
    final int id; final Window w; final JRootPane rp; final LightweightFrameWrapper lw = new LightweightFrameWrapper();
    final ReentrantLock paint = new ReentrantLock();
    int[] data; int stride, bw, bh; double sx = 1, sy = 1;   // the JDK's buffer: logical bw×bh, device stride
    int cw, ch;                                               // the content size (logical px) the frame was given
    Rectangle dirty;                                          // device px, since the page last read
    boolean modal, focusable; SecondaryLoop loop; volatile boolean gone;
    Window lwWin;                                             // the offscreen frame itself (a dialog made over his panel names IT as its owner)
    int ox, oy;                                               // where his window's content sits on the (pretend) screen
    Rec(int id, Window w, JRootPane rp) { this.id = id; this.w = w; this.rp = rp; }
    @Override public JComponent getComponent() { return rp; }
    @Override public void paintLock() { paint.lock(); }
    @Override public void paintUnlock() { paint.unlock(); }
    @Override public void imageBufferReset(int[] d, int x, int y, int width, int height, int linestride) { imageBufferReset(d, x, y, width, height, linestride, 1, 1); }
    @Override public void imageBufferReset(int[] d, int x, int y, int width, int height, int linestride, double scaleX, double scaleY) {
      paint.lock(); try { data = d; stride = linestride; bw = width; bh = height; sx = scaleX; sy = scaleY; dirty = new Rectangle(0, 0, dw(), dh()); } finally { paint.unlock(); }
      bump();
    }
    @Override public void imageReshaped(int x, int y, int width, int height) { paint.lock(); try { bw = width; bh = height; dirty = new Rectangle(0, 0, dw(), dh()); } finally { paint.unlock(); } bump(); }
    @Override public void imageUpdated(int x, int y, int width, int height) {
      paint.lock(); try {
        int x0 = (int) Math.floor(x * sx), y0 = (int) Math.floor(y * sy), x1 = (int) Math.ceil((x + width) * sx), y1 = (int) Math.ceil((y + height) * sy);
        Rectangle r = new Rectangle(x0, y0, x1 - x0, y1 - y0).intersection(new Rectangle(0, 0, dw(), dh()));
        if (r.isEmpty()) return;
        dirty = dirty == null ? r : dirty.union(r);
      } finally { paint.unlock(); }
      bump();
    }
    int dw() { return Math.min(stride, (int) Math.round(bw * sx)); }
    int dh() { return data == null || stride == 0 ? 0 : Math.min(data.length / stride, (int) Math.round(bh * sy)); }
    @Override public void focusGrabbed() {}
    @Override public void focusUngrabbed() {}
    @Override public void preferredSizeChanged(int width, int height) {}
    @Override public void maximumSizeChanged(int width, int height) {}
    @Override public void minimumSizeChanged(int width, int height) {}
    @Override public <T extends DragGestureRecognizer> T createDragGestureRecognizer(Class<T> c, DragSource ds, Component comp, int act, DragGestureListener l) { return null; }
    @Override public DragSourceContextWrapper createDragSourceContext(DragGestureEvent e) throws InvalidDnDOperationException { throw new InvalidDnDOperationException("drag and drop is not wired in the java box"); }
    @Override public void addDropTarget(DropTarget dt) {}
    @Override public void removeDropTarget(DropTarget dt) {}
  }

  // ── the hooks (OzBox.java lays them) ──
  static boolean ours(Object o) { String n = o.getClass().getName(); return n.startsWith("sun.swing.JLightweightFrame") || n.startsWith("sun.awt.") || n.startsWith("sun.lwawt."); }

  // Window.show / Dialog.show. true = handled here, the Mac never sees the window.
  static boolean show(Object o) {
    if (ours(o)) return false;
    Window w = (Window) o;
    if (!(w instanceof RootPaneContainer)) {
      System.err.println("[java box] " + w.getClass().getName() + " is a plain AWT window (no Swing root pane), which the box cannot hold yet. It was not shown. Gear → Java windows → pop out runs it the old way.");
      return true;
    }
    Rec r = recs.get(w);
    if (r != null) { onEdt(() -> front(r)); return true; }
    final Rec[] made = new Rec[1];
    onEdt(() -> made[0] = mount(w));
    Rec m = made[0];
    if (m != null && m.modal && !m.gone) {   // block like Dialog.show does: a nested event pump on the EDT, a plain wait on any other thread
      m.loop.enter();
    }
    return true;
  }

  // Window.hide / Window.dispose: the window leaves the box (the method itself then runs as it always does)
  static boolean gone(Object o) {
    if (ours(o)) return false;
    Rec r = recs.remove(o);
    if (r == null) return false;
    r.gone = true;
    synchronized (order) { order.remove(r); }
    if (r.loop != null) r.loop.exit();
    // the root pane stays where it is: a second show of the same window moves it into a new frame (mount takes w.getRootPane(), the field)
    EventQueue.invokeLater(() -> { try { r.lw.dispose(); } catch (Throwable e) {} activateTop(); });
    bump();
    return false;
  }

  // Window.pack while boxed: the root pane is not the window's child now, so size it from the root pane (what pack would have done)
  //   (and after it was boxed once and hidden: the root pane is still away, so the same rule)
  static boolean pack(Object o) {
    JRootPane rp = movedRoot(o); if (rp == null) return false;
    Window w = (Window) o; Insets in = w.getInsets(); Dimension d = rp.getPreferredSize();
    w.setSize(d.width + in.left + in.right, d.height + in.top + in.bottom);
    rp.validate();
    return true;
  }
  static JRootPane movedRoot(Object o) { if (!(o instanceof RootPaneContainer) || ours(o)) return null; JRootPane rp = ((RootPaneContainer) o).getRootPane(); return rp != null && rp.getParent() != o ? rp : null; }

  // Component.repaint on a boxed WINDOW (a JFrame subclass calling repaint()): repaint what is in the box
  static boolean repaint(Object o) {
    if (!(o instanceof Window)) return false;
    JRootPane rp = movedRoot(o); if (rp == null) return false;
    rp.repaint(); return true;
  }

  // Container.validate on a boxed WINDOW (his frame.revalidate() after setContentPane): lay out the root pane, where the content is now
  static boolean validate(Object o) {
    if (!(o instanceof Window)) return false;
    JRootPane rp = movedRoot(o); if (rp == null) return false;
    rp.validate(); return true;
  }

  static void onEdt(Runnable r) {
    if (EventQueue.isDispatchThread()) { r.run(); return; }
    try { EventQueue.invokeAndWait(r); } catch (Exception e) { throw new RuntimeException(e); }
  }

  static Rec mount(Window w) {
    if (!w.isDisplayable()) w.addNotify();   // a peer, NEVER ordered front: it gives the real insets (title bar), as Eclipse's window has
    w.validate();
    JRootPane rp = ((RootPaneContainer) w).getRootPane();
    Insets in = w.getInsets();
    int cw = Math.max(1, w.getWidth() - in.left - in.right), ch = Math.max(1, w.getHeight() - in.top - in.bottom);
    Rec r = new Rec(nextId++, w, rp);
    r.cw = cw; r.ch = ch;
    r.modal = w instanceof Dialog && ((Dialog) w).isModal();
    r.focusable = w.getFocusableWindowState();
    if (r.modal) r.loop = Toolkit.getDefaultToolkit().getSystemEventQueue().createSecondaryLoop();
    try { VISIBLE.setBoolean(w, true); } catch (Exception e) {}   // what Window.show would have set: JOptionPane closes only a dialog that isVisible()
    r.lw.setContent(r);   // moves rp out of his window into the offscreen frame
    r.lw.notifyDisplayChanged(SCALE, SCALE);
    // the offscreen frame sits where his window's content would be on screen, so a dialog centred on his panel, a popup under a combo box
    //   and getLocationOnScreen() all agree with his window's own numbers (26 Nov: at 0,0 his Trivia warning centred 100,128 off its frame)
    r.ox = w.getX() + in.left; r.oy = w.getY() + in.top;
    r.lw.setBounds(r.ox, r.oy, cw, ch);
    r.lw.setVisible(true);
    r.lwWin = SwingUtilities.getWindowAncestor(rp);
    reannounce(rp);
    w.addComponentListener(new ComponentAdapter() {
      @Override public void componentResized(ComponentEvent e) { Rec q = recs.get(w); if (q == null) return; Insets i = w.getInsets(); q.cw = Math.max(1, w.getWidth() - i.left - i.right); q.ch = Math.max(1, w.getHeight() - i.top - i.bottom); q.lw.setBounds(q.ox, q.oy, q.cw, q.ch); bump(); }
      @Override public void componentMoved(ComponentEvent e) { Rec q = recs.get(w); if (q == null) return; Insets i = w.getInsets(); q.ox = w.getX() + i.left; q.oy = w.getY() + i.top; q.lw.setBounds(q.ox, q.oy, q.cw, q.ch); bump(); }
    });
    w.addPropertyChangeListener("title", e -> bump());
    recs.put(w, r);
    synchronized (order) { order.add(r); }
    activateTop();
    EventQueue.invokeLater(() -> { firstFocus(r); Window lwWin = SwingUtilities.getWindowAncestor(rp); if (lwWin != null) { lwWin.validate(); lwWin.repaint(); } rp.repaint(); });
    Toolkit.getDefaultToolkit().getSystemEventQueue().postEvent(new WindowEvent(w, WindowEvent.WINDOW_OPENED));
    bump();
    return r;
  }

  // ⭐ 26 Nov 2026, late (found in the INSTALLED Monaco with his buffy/BuffyMain, "Hamlet, typed": a blank desk, no typewriter, no paper,
  //   the JTextArea 0 px wide). Moving the root pane into the offscreen frame runs removeNotify() over the whole tree, and Component.removeNotify
  //   calls EventQueue.removeSourceEvents(this, false): EVERY pending ComponentEvent for those components is thrown away (only focus, window,
  //   key, sequenced and input-method events survive; JDK 26 EventQueue.java:1131). His pack() in the constructor had just posted
  //   COMPONENT_RESIZED for his JLayeredPane, whose listener (layoutLayers) is the ONLY thing that places the paper and the typewriter, so it
  //   never ran. Measured with a 20-line probe (a JLayeredPane + listener + pack + setVisible): no componentResized ever arrived in the box.
  //   My two labs passed because BorderLayout places everything itself; a hand layout on componentResized is the case that breaks.
  //   So, once the move is done: every component in the moved tree that LISTENS for component events hears once about the bounds it has now
  //   (resized + moved), as a real first show would have delivered. A repeat resize at the same size is harmless to a layout listener.
  //   Still true and not repaired: a MouseEvent or PaintEvent queued in that same instant is also dropped (nobody is pointing yet; we repaint).
  static void reannounce(Component c) {
    if (c.getComponentListeners().length > 0) {
      post(new ComponentEvent(c, ComponentEvent.COMPONENT_RESIZED));
      post(new ComponentEvent(c, ComponentEvent.COMPONENT_MOVED));
    }
    if (c instanceof java.awt.Container) for (Component k : ((java.awt.Container) c).getComponents()) reannounce(k);
  }

  static void firstFocus(Rec r) {
    if (r.gone || !r.focusable) return;
    JOptionPane op = find(r.rp, JOptionPane.class);
    if (op != null) { op.selectInitialValue(); return; }
    Window lwWin = SwingUtilities.getWindowAncestor(r.rp);
    if (lwWin == null) return;
    Component c = lwWin.getMostRecentFocusOwner();
    if (c == null && lwWin.getFocusTraversalPolicy() != null) c = lwWin.getFocusTraversalPolicy().getInitialComponent(lwWin);
    if (c != null) c.requestFocusInWindow();
  }
  static <T> T find(Component c, Class<T> k) {
    if (k.isInstance(c)) return k.cast(c);
    if (c instanceof java.awt.Container) for (Component k2 : ((java.awt.Container) c).getComponents()) { T t = find(k2, k); if (t != null) return t; }
    return null;
  }

  // the front window is the active one (a modal dialog is always front); the rest are not
  static void front(Rec r) {
    synchronized (order) {
      Rec top = topModal();
      if (top != null && top != r) return;   // a modal dialog is up: only it may come forward
      order.remove(r); order.add(r);
    }
    activateTop(); bump();
  }
  static Rec topModal() { for (int i = order.size() - 1; i >= 0; i--) if (order.get(i).modal) return order.get(i); return null; }
  static void activateTop() {
    Rec top = null;
    synchronized (order) { for (int i = order.size() - 1; i >= 0; i--) if (order.get(i).focusable) { top = order.get(i); break; } }
    for (Rec q : recs.values()) { try { q.lw.emulateActivation(q == top); } catch (Throwable e) {} }
  }

  // ── input from the page, on the EDT ──
  static Rec byId(int id) { for (Rec r : recs.values()) if (r.id == id) return r; return null; }
  static long lastIn = 0;   // when the last input line arrived (for the page's lag number: input → the next frame)

  static final boolean DEBUG = Boolean.getBoolean("oz.box.debug");
  static void input(String line) {
    if (DEBUG) System.err.println("[java box] in: " + line);
    Map<String, String> a = new HashMap<>();
    for (String kv : line.split("&")) { int e = kv.indexOf('='); if (e > 0) a.put(kv.substring(0, e), URLDecoder.decode(kv.substring(e + 1), StandardCharsets.UTF_8)); }
    Rec r = byId(i(a, "id")); if (r == null) return;
    String t = a.getOrDefault("t", "");
    synchronized (order) { Rec m = topModal(); if (m != null && m != r && !t.equals("move")) return; }   // a modal dialog is up: the others are blocked, as on a Mac
    int x = i(a, "x"), y = i(a, "y"), mods = i(a, "m");
    long when = System.currentTimeMillis();
    switch (t) {
      case "down": case "up": case "move": case "drag": case "click": case "enter": case "exit": {
        int id = t.equals("down") ? MouseEvent.MOUSE_PRESSED : t.equals("up") ? MouseEvent.MOUSE_RELEASED : t.equals("click") ? MouseEvent.MOUSE_CLICKED
            : t.equals("drag") ? MouseEvent.MOUSE_DRAGGED : t.equals("enter") ? MouseEvent.MOUSE_ENTERED : t.equals("exit") ? MouseEvent.MOUSE_EXITED : MouseEvent.MOUSE_MOVED;
        int b = i(a, "b"), button = b == 0 ? MouseEvent.BUTTON1 : b == 2 ? MouseEvent.BUTTON3 : b == 1 ? MouseEvent.BUTTON2 : MouseEvent.NOBUTTON;
        if (t.equals("move") || t.equals("enter") || t.equals("exit")) button = MouseEvent.NOBUTTON;
        if (t.equals("down")) front(r);
        boolean popup = t.equals("down") && button == MouseEvent.BUTTON3;
        MouseEvent me = r.lw.createMouseEvent(r.lw, id, when, mods, x, y, r.ox + x, r.oy + y, Math.max(0, i(a, "c")), popup, button);
        post(me);
        break;
      }
      case "wheel": post(r.lw.createMouseWheelEvent(r.lw, mods, x, y, i(a, "r"))); break;
      case "kdown": case "kup": {
        int code = i(a, "k");
        KeyEvent ke = r.lw.createKeyEvent(r.lw, t.equals("kdown") ? KeyEvent.KEY_PRESSED : KeyEvent.KEY_RELEASED, when, mods, code, KeyEvent.CHAR_UNDEFINED);
        post(ke);
        break;
      }
      case "ktype": {
        String s = a.getOrDefault("ch", ""); if (s.isEmpty()) return;
        KeyEvent ke = r.lw.createKeyEvent(r.lw, KeyEvent.KEY_TYPED, when, mods, KeyEvent.VK_UNDEFINED, s.charAt(0));
        post(ke);
        break;
      }
      case "close": EventQueue.invokeLater(() -> r.w.dispatchEvent(new WindowEvent(r.w, WindowEvent.WINDOW_CLOSING))); break;   // the title bar's ✕: his close operation decides, as on a Mac
      case "front": EventQueue.invokeLater(() -> front(r)); break;
      default: break;
    }
  }
  // ⚠ SwingInterOpUtils.postEvent(wrapper, e) looks up an AppContext for the WRAPPER object, finds none and drops the event without a word
  //   (measured 26 Nov in a probe: no MOUSE_PRESSED was ever dispatched). The event's source is the JLightweightFrame itself, so it goes
  //   on the system queue like any other event.
  static void post(AWTEvent e) { Toolkit.getDefaultToolkit().getSystemEventQueue().postEvent(e); }
  static int i(Map<String, String> a, String k) { try { return (int) Math.round(Double.parseDouble(a.getOrDefault(k, "0"))); } catch (Exception e) { return 0; } }

  // ── the port: a small HTTP/1.1 server, daemon threads, so it never keeps his program alive ──
  static int port;
  static void start(int p) throws IOException {
    try { VISIBLE = Component.class.getDeclaredField("visible"); VISIBLE.setAccessible(true); } catch (Exception e) { VISIBLE = null; }
    ServerSocket ss = new ServerSocket();
    ss.setReuseAddress(true);   // a ▶ right after a ■ finds the last run's port still closing
    try { ss.bind(new java.net.InetSocketAddress(InetAddress.getLoopbackAddress(), p), 16); }
    catch (IOException e) { System.err.println("[java box] port " + p + " is taken (" + e.getMessage() + "), so the program was stopped before main rather than open a Mac window. Press ▶ again."); Runtime.getRuntime().halt(4); }
    port = ss.getLocalPort();
    System.setProperty("oz.box.bound", String.valueOf(port));
    Thread acc = new Thread(() -> { while (true) { try { Socket s = ss.accept(); Thread h = new Thread(() -> serve(s), "java-box-conn"); h.setDaemon(true); h.start(); } catch (IOException e) { return; } } }, "java-box-port");
    acc.setDaemon(true); acc.start();
  }

  static String readLine(InputStream in) throws IOException {
    ByteArrayOutputStream b = new ByteArrayOutputStream(); int c;
    while ((c = in.read()) >= 0) { if (c == '\n') break; if (c != '\r') b.write(c); }
    if (c < 0 && b.size() == 0) return null;
    return b.toString(StandardCharsets.ISO_8859_1);
  }

  static void serve(Socket s) {
    try (s) {
      s.setTcpNoDelay(true);
      InputStream in = s.getInputStream(); OutputStream out = s.getOutputStream();
      while (true) {
        String req = readLine(in); if (req == null || req.isEmpty()) return;
        int len = 0; String h;
        while ((h = readLine(in)) != null && !h.isEmpty()) { int c = h.indexOf(':'); if (c > 0 && h.substring(0, c).trim().equalsIgnoreCase("content-length")) len = Integer.parseInt(h.substring(c + 1).trim()); }
        byte[] body = in.readNBytes(len);
        String[] parts = req.split(" "); if (parts.length < 2) return;
        String path = parts[1], q = ""; int qi = path.indexOf('?'); if (qi >= 0) { q = path.substring(qi + 1); path = path.substring(0, qi); }
        Map<String, String> qs = new HashMap<>(); for (String kv : q.split("&")) { int e = kv.indexOf('='); if (e > 0) qs.put(kv.substring(0, e), kv.substring(e + 1)); }
        switch (path) {
          case "/": case "/index.html": { byte[] page = page(); send(out, 200, "text/html; charset=utf-8", page, null); break; }
          case "/poll": send(out, 200, "application/json", poll(qs).getBytes(StandardCharsets.UTF_8), null); break;
          case "/tree": send(out, 200, "application/json", tree().getBytes(StandardCharsets.UTF_8), null); break;
          case "/px": { int id = 0; try { id = Integer.parseInt(qs.getOrDefault("id", "0")); } catch (Exception e) {} px(out, byId(id), "1".equals(qs.get("full"))); break; }
          case "/in": {
            lastIn = System.nanoTime();
            String all = new String(body, StandardCharsets.UTF_8);
            EventQueue.invokeLater(() -> { for (String l : all.split("\n")) if (!l.isBlank()) try { input(l.trim()); } catch (Throwable e) { System.err.println("[java box] input: " + e); } });
            send(out, 204, "text/plain", new byte[0], null); break;
          }
          default: send(out, 404, "text/plain", "not here".getBytes(StandardCharsets.UTF_8), null);
        }
      }
    } catch (IOException e) { /* the page went away */ }
  }

  static void send(OutputStream out, int code, String type, byte[] body, String extra) throws IOException {
    String head = "HTTP/1.1 " + code + (code == 200 ? " OK" : code == 204 ? " No Content" : " Not Found") + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.length
        + "\r\nCache-Control: no-store\r\nConnection: keep-alive\r\n" + (extra == null ? "" : extra) + "\r\n";
    out.write(head.getBytes(StandardCharsets.ISO_8859_1)); out.write(body); out.flush();
  }

  static byte[] PAGE;
  static byte[] page() throws IOException {
    if (PAGE == null) { try (InputStream i = Box.class.getResourceAsStream("/ozbox/box.html")) { PAGE = i == null ? "<p>box.html is missing from the jar</p>".getBytes(StandardCharsets.UTF_8) : i.readAllBytes(); } }
    return PAGE;
  }

  static String esc(String s) { StringBuilder b = new StringBuilder(); for (char c : String.valueOf(s == null ? "" : s).toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32) b.append(String.format("\\u%04x", (int) c)); else b.append(c); } return b.toString(); }

  // the long poll: answer at once if the version moved past ?v, else wait up to 1.5 s for it to move
  static String poll(Map<String, String> qs) {
    long seen = 0; try { seen = Long.parseLong(qs.getOrDefault("v", "0")); } catch (Exception e) {}
    long v;
    synchronized (LOCK) { long until = System.currentTimeMillis() + 1500; while (ver == seen) { long left = until - System.currentTimeMillis(); if (left <= 0) break; try { LOCK.wait(left); } catch (InterruptedException e) { break; } } v = ver; }
    StringBuilder b = new StringBuilder("{\"v\":").append(v).append(",\"scale\":").append(SCALE).append(",\"wins\":[");
    List<Rec> list; synchronized (order) { list = new ArrayList<>(order); }
    boolean first = true;
    for (Rec r : list) {
      if (r.gone) continue;
      Rectangle d; int dw, dh; r.paint.lock(); try { d = r.dirty; dw = r.dw(); dh = r.dh(); } finally { r.paint.unlock(); }
      String title = r.w instanceof Frame ? ((Frame) r.w).getTitle() : r.w instanceof Dialog ? ((Dialog) r.w).getTitle() : "";
      Insets in = r.w.getInsets();
      Window owner = r.w.getOwner(); Rec or = owner == null ? null : recs.get(owner);
      if (or == null && owner != null) for (Rec q : list) if (q.lwWin == owner) or = q;   // a dialog made over his panel: its owner is the offscreen frame
      if (!first) b.append(','); first = false;
      b.append("{\"id\":").append(r.id).append(",\"title\":\"").append(esc(title)).append("\",\"w\":").append(r.cw).append(",\"h\":").append(r.ch)
       .append(",\"dw\":").append(dw).append(",\"dh\":").append(dh)
       .append(",\"x\":").append(r.w.getX() + in.left).append(",\"y\":").append(r.w.getY() + in.top)
       .append(",\"modal\":").append(r.modal).append(",\"focusable\":").append(r.focusable)
       .append(",\"bare\":").append(!(r.w instanceof Frame || r.w instanceof Dialog) || (r.w instanceof Frame && ((Frame) r.w).isUndecorated()) || (r.w instanceof Dialog && ((Dialog) r.w).isUndecorated()))
       .append(",\"owner\":").append(or == null ? 0 : or.id)
       .append(",\"dirty\":").append(d != null && !d.isEmpty()).append('}');
    }
    b.append("],\"focus\":\"").append(esc(focusName())).append("\"}");
    return b.toString();
  }
  static String focusName() { Component c = KeyboardFocusManager.getCurrentKeyboardFocusManager().getFocusOwner(); return c == null ? "" : c.getClass().getSimpleName(); }

  // ── /tree: what is in each window, by NAME, read off Swing's own accessible names (a button's text, a field's label): the words a screen
  //    reader would say, with where each one sits in its window (logical px). The seat test drives his lab by these names; the box page can
  //    hand them to VoiceOver later. Read on the EDT, so the tree is consistent. ──
  static String tree() {
    StringBuilder b = new StringBuilder("[");
    onEdt(() -> {
      List<Rec> list; synchronized (order) { list = new ArrayList<>(order); }
      boolean first = true;
      for (Rec r : list) {
        if (r.gone) continue;
        if (!first) b.append(','); first = false;
        b.append("{\"id\":").append(r.id).append(",\"items\":[");
        int[] n = { 0 };
        walk(r.rp, r.rp, b, n);
        b.append("]}");
      }
    });
    return b.append("]").toString();
  }
  static void walk(Component c, JRootPane rp, StringBuilder b, int[] n) {
    if (!c.isShowing()) return;
    String text = null, role = c.getClass().getSimpleName();
    if (c instanceof javax.swing.AbstractButton) text = ((javax.swing.AbstractButton) c).getText();
    else if (c instanceof javax.swing.JLabel) text = ((javax.swing.JLabel) c).getText();
    else if (c instanceof javax.swing.text.JTextComponent) text = ((javax.swing.text.JTextComponent) c).getText();
    String name = null; try { if (c.getAccessibleContext() != null) name = c.getAccessibleContext().getAccessibleName(); } catch (Throwable e) {}
    if ((text != null && !text.isEmpty()) || (name != null && !name.isEmpty()) || c instanceof javax.swing.text.JTextComponent || c instanceof javax.swing.AbstractButton) {
      Rectangle r = SwingUtilities.convertRectangle(c.getParent(), c.getBounds(), rp);
      if (n[0]++ > 0) b.append(',');
      b.append("{\"role\":\"").append(esc(role)).append("\",\"text\":\"").append(esc(text == null ? "" : text)).append("\",\"name\":\"").append(esc(name == null ? "" : name))
       .append("\",\"x\":").append(r.x).append(",\"y\":").append(r.y).append(",\"w\":").append(r.width).append(",\"h\":").append(r.height)
       .append(",\"on\":").append(c.isEnabled()).append(",\"focus\":").append(c.isFocusOwner()).append('}');
    }
    if (c instanceof java.awt.Container) for (Component k : ((java.awt.Container) c).getComponents()) walk(k, rp, b, n);
  }

  // one window's changed rectangle as raw RGBA: 16 bytes (x y w h, big-endian ints, device px), then w*h*4 bytes
  static void px(OutputStream out, Rec r, boolean full) throws IOException {
    if (r == null) { send(out, 404, "text/plain", new byte[0], null); return; }
    byte[] body;
    r.paint.lock();
    try {
      Rectangle d = full ? new Rectangle(0, 0, r.dw(), r.dh()) : r.dirty;
      r.dirty = null;
      if (d == null || d.isEmpty() || r.data == null) { body = new byte[16]; }
      else {
        int w = d.width, h = d.height; body = new byte[16 + w * h * 4];
        putInt(body, 0, d.x); putInt(body, 4, d.y); putInt(body, 8, w); putInt(body, 12, h);
        int o = 16; int[] px = r.data; int st = r.stride;
        for (int y = 0; y < h; y++) {
          int row = (d.y + y) * st + d.x;
          for (int x = 0; x < w; x++) {
            int p = px[row + x], a = p >>> 24, rr = (p >> 16) & 255, g = (p >> 8) & 255, bl = p & 255;
            if (a != 255 && a != 0) { rr = Math.min(255, rr * 255 / a); g = Math.min(255, g * 255 / a); bl = Math.min(255, bl * 255 / a); }   // the JDK's buffer is premultiplied
            body[o++] = (byte) rr; body[o++] = (byte) g; body[o++] = (byte) bl; body[o++] = (byte) a;
          }
        }
      }
    } finally { r.paint.unlock(); }
    send(out, 200, "application/octet-stream", body, null);
  }
  static void putInt(byte[] b, int o, int v) { b[o] = (byte) (v >>> 24); b[o + 1] = (byte) (v >>> 16); b[o + 2] = (byte) (v >>> 8); b[o + 3] = (byte) v; }
}
