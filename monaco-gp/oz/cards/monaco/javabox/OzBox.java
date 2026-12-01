// OzBox.java — JAVA IN THE BOX (26 Nov 2026, the java-box lane). His words: "I want monaco in full screen, and to forget I am on a mac, right
//   now jvm swing pulls me out of full screen on monaco and opens a new app, can that be in monaco as a card that opens … java in box helper,
//   no toggle, java in box as default, can be a setting in a gear somewhere if you want pop out."
//
// WHAT IT IS: a java AGENT (-javaagent:ozbox.jar) that rides in the SAME JVM as his program. His main runs exactly as it would in Eclipse; only
//   the moment a window would go on the Mac's screen is changed. The road is the recon's (b): TNG/state/RECON-chrome-box-2026-11-26.md, STEP 2.
//
//   1. THE HOOK. Before any AWT class loads, the agent rewrites four JDK methods with the JDK's own classfile API (java.lang.classfile, final
//      in JDK 24): Window.show · Dialog.show (setVisible(true) lands in one of them) · Window.hide · Window.dispose · Window.pack,
//      Component.repaint(long,int,int,int,int) and Container.validate(). Each gets three instructions at its start: look up a Predicate in System.getProperties()
//      (java.base, which java.desktop can always see, so no module is opened for the call) and, if it answers true, return. Nothing else in the
//      JDK changes. If the hook cannot be laid, the agent STOPS the JVM before main: a window must never pop out by accident (his rule).
//   2. THE WINDOW. A shown JFrame / JDialog / JWindow keeps every field it had; only its JRootPane is moved into a LightweightFrameWrapper
//      (jdk.swing.interop, exported by jdk.unsupported.desktop: the JDK's own offscreen frame, the one JavaFX's SwingNode is built on). That
//      frame paints into an int[] the JDK hands us (imageBufferReset · imageUpdated), has real focus (emulateActivation) and takes posted mouse
//      and key events, so a caret blinks, Tab moves, a button arms and fires. No NSWindow is ever ordered front; apple.awt.UIElement keeps the
//      JVM out of the Dock and the app switcher, so Monaco keeps full screen.
//      A modal JDialog (every JOptionPane) blocks the way Swing's own does: a SecondaryLoop, from the EDT or from main.
//   3. THE PORT. A tiny HTTP server on 127.0.0.1:<oz.box.port>, daemon threads only (so his program still ends when it would have ended):
//        GET  /       the page (box.html, beside this file in the jar): every window drawn on a canvas, dialogs over their owner
//        GET  /poll   long-poll: the window list, sizes, titles, which ones have new pixels
//        GET  /px     one window's changed rectangle, raw RGBA (a 16-byte header: x y w h)
//        POST /in     mouse · wheel · keys · close · front, one event per line
//   Console output is untouched: System.out and System.err are his program's, read by main.js java_poll as before.
//
// ⚠ KNOWN EDGES (the recon's "hard parts", where they stand): popup menus and tooltips that do not fit inside the window become their own
//   small boxed window (a JWindow), placed where Swing put them. A plain AWT Frame (java.awt.Button, not Swing) has no root pane to move: it
//   is said on stderr and STOPPED, never shown. IME (an input method's floating window) is not wired. Drag and drop between windows is not wired.
package ozbox;

import java.lang.classfile.ClassFile;
import java.lang.classfile.ClassModel;
import java.lang.classfile.ClassTransform;
import java.lang.classfile.CodeBuilder;
import java.lang.classfile.CodeElement;
import java.lang.classfile.CodeTransform;
import java.lang.classfile.MethodModel;
import java.lang.classfile.MethodTransform;
import java.lang.constant.ClassDesc;
import java.lang.constant.MethodTypeDesc;
import java.lang.instrument.ClassFileTransformer;
import java.lang.instrument.Instrumentation;
import java.security.ProtectionDomain;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;

public final class OzBox {
  static volatile int hooked = 0;   // how many of the methods below were rewritten; the agent refuses to go on with fewer
  static final int WANT = 7;

  // which methods, and what the hook does there. skip = an answer of true returns from the method before its first line.
  static String keyFor(String cls, String name, String desc) {
    if (cls.equals("java/awt/Window")) {
      if (name.equals("show") && desc.equals("()V")) return "oz.box.show";
      if (name.equals("hide") && desc.equals("()V")) return "oz.box.gone";
      if (name.equals("dispose") && desc.equals("()V")) return "oz.box.gone";
      if (name.equals("pack") && desc.equals("()V")) return "oz.box.pack";
    }
    if (cls.equals("java/awt/Dialog") && name.equals("show") && desc.equals("()V")) return "oz.box.show";
    if (cls.equals("java/awt/Component") && name.equals("repaint") && desc.equals("(JIIII)V")) return "oz.box.repaint";
    // (26 Nov, found by his Trivia: setContentPane(screen); revalidate(); repaint() on the FRAME validated an empty window, the root pane
    //   being in the box, so the end screen came up with every width negative and was never painted). Container.validate on a boxed window
    //   validates the root pane instead.
    if (cls.equals("java/awt/Container") && name.equals("validate") && desc.equals("()V")) return "oz.box.validate";
    return null;
  }

  static final ClassDesc CD_SYSTEM = ClassDesc.of("java.lang.System"), CD_PROPS = ClassDesc.of("java.util.Properties"),
      CD_PRED = ClassDesc.of("java.util.function.Predicate"), CD_OBJ = ClassDesc.of("java.lang.Object");

  // at the method's start:  Object h = System.getProperties().get(key); if (h != null && ((Predicate) h).test(this)) return;
  static CodeTransform inject(String key) {
    return new CodeTransform() {
      @Override public void atStart(CodeBuilder b) {
        var isNull = b.newLabel(); var go = b.newLabel();
        b.invokestatic(CD_SYSTEM, "getProperties", MethodTypeDesc.of(CD_PROPS));
        b.ldc(key);
        b.invokevirtual(CD_PROPS, "get", MethodTypeDesc.of(CD_OBJ, CD_OBJ));
        b.dup();
        b.ifnull(isNull);
        b.checkcast(CD_PRED);
        b.aload(0);
        b.invokeinterface(CD_PRED, "test", MethodTypeDesc.of(java.lang.constant.ConstantDescs.CD_boolean, CD_OBJ));
        b.ifeq(go);
        b.return_();
        b.labelBinding(isNull);
        b.pop();
        b.labelBinding(go);
      }
      @Override public void accept(CodeBuilder b, CodeElement e) { b.with(e); }
    };
  }

  static byte[] rewrite(String cls, byte[] bytes) {
    ClassFile cf = ClassFile.of();
    ClassModel cm = cf.parse(bytes);
    ClassTransform ct = (cb, ce) -> {
      if (ce instanceof MethodModel mm) {
        String key = keyFor(cls, mm.methodName().stringValue(), mm.methodType().stringValue());
        if (key != null && mm.code().isPresent()) { cb.transformMethod(mm, MethodTransform.transformingCode(inject(key))); hooked++; return; }
      }
      cb.with(ce);
    };
    return cf.transformClass(cm, ct);
  }

  public static void premain(String arg, Instrumentation inst) throws Exception {
    System.setProperty("apple.awt.UIElement", "true");   // no Dock tile, no app switch, no menu bar: the JVM is a helper, never an app
    // the box reads the offscreen frame's OWN back buffer, under its paint lock. With the JDK's default copy buffer on, only the strips a
    //   repaint named were ever copied, and the first full read showed one button on a blank window (measured, 26 Nov).
    System.setProperty("swing.jlf.copyBufferEnabled", "false");
    ClassFileTransformer t = new ClassFileTransformer() {
      @Override public byte[] transform(Module m, ClassLoader l, String name, Class<?> c, ProtectionDomain pd, byte[] buf) {
        if (!"java/awt/Window".equals(name) && !"java/awt/Dialog".equals(name) && !"java/awt/Component".equals(name) && !"java/awt/Container".equals(name)) return null;
        try { return rewrite(name, buf); } catch (Throwable e) { System.err.println("[java box] could not lay the hook in " + name + ": " + e); return null; }
      }
    };
    inst.addTransformer(t, true);
    // load (not initialise) the three classes now, so the hook is laid before his main runs; retransform any that were already loaded
    for (Class<?> c : inst.getAllLoadedClasses()) {
      String n = c.getName();
      if (n.equals("java.awt.Window") || n.equals("java.awt.Dialog") || n.equals("java.awt.Component") || n.equals("java.awt.Container")) inst.retransformClasses(c);
    }
    Class.forName("java.awt.Dialog", false, null);   // loads Component · Container · Window · Dialog through the transformer
    inst.removeTransformer(t);
    if (hooked < WANT) {
      System.err.println("[java box] only " + hooked + " of " + WANT + " window hooks were laid, so the program was stopped before main rather than open a Mac window. Gear → Java windows → pop out runs it the old way.");
      Runtime.getRuntime().halt(3);
    }
    // the box reaches into java.awt (Component.visible) and sun.swing: open just those packages to this agent, nothing wider
    Module desk = Class.forName("java.awt.Component", false, null).getModule(), me = OzBox.class.getModule();
    inst.redefineModule(desk, Set.of(), Map.of(), Map.of("java.awt", Set.of(me)), Set.of(), Map.of());
    int port = Integer.getInteger("oz.box.port", 0);
    Box.start(port);
    java.util.Properties p = System.getProperties();
    p.put("oz.box.show", (Predicate<Object>) Box::show);
    p.put("oz.box.gone", (Predicate<Object>) Box::gone);
    p.put("oz.box.pack", (Predicate<Object>) Box::pack);
    p.put("oz.box.repaint", (Predicate<Object>) Box::repaint);
    p.put("oz.box.validate", (Predicate<Object>) Box::validate);
  }
}
