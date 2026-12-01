// Measures the rules the way Google limits them (2 Dec 2026, docs/rules-publication.md). Google refuses a release
// whose compiled rules pass 256,000 bytes, and neither the emulator nor the compile check says so. This compiles the
// file with the compiler inside the Firestore emulator, drops the source positions and prints that size times 1.0181,
// which matched Google's own two refusals to within about 50 bytes (258,755 and 257,484). Run through scripts/rules-size.mjs.
// The placeholders are filled with stand-ins of Leichhardt's lengths; a venue with a longer PIN or email compiles a
// few hundred bytes larger, which the 6,000-byte margin below Google's limit (fails here from 250,000) covers.
import com.google.firebase.rules.lang.*;
import com.google.firebase.rules.v1.*;
import com.google.protobuf.*;
import java.nio.file.*;
import java.util.*;
public class RulesSize {
  static Message strip(Message m, Set<String> drop) {
    Message.Builder b = m.toBuilder();
    for (Descriptors.FieldDescriptor f : m.getDescriptorForType().getFields()) {
      if (drop.contains(f.getName())) { b.clearField(f); continue; }
      if (f.getJavaType() != Descriptors.FieldDescriptor.JavaType.MESSAGE) continue;
      if (f.isRepeated()) {
        int n = m.getRepeatedFieldCount(f); b.clearField(f);
        for (int i = 0; i < n; i++) b.addRepeatedField(f, strip((Message) m.getRepeatedField(f, i), drop));
      } else if (m.hasField(f)) b.setField(f, strip((Message) m.getField(f), drop));
    }
    return b.build();
  }
  public static void main(String[] a) throws Exception {
    String text = new String(Files.readAllBytes(Paths.get(a[0])), "UTF-8")
      .replace("KITCHEN_PIN", "123456").replace("OWNER_EMAIL", "owner@example.com")
      .replace("PLATFORM_EMAIL", "platform@example.com").replace("PLATFORM_ID", "platformid");
    Source src = Source.newBuilder().addFiles(com.google.firebase.rules.v1.File.newBuilder().setName("firestore.rules").setContent(text)).build();
    CompileResult r = FirebaseRulesProtoCompiler.createStandalone(com.google.firebase.rules.lang.common.FirebaseRulesLangOptions.builder().allowTernaryOperator(true).build()).compile(src);
    if (r.hasCompilationError()) { System.out.println("ERROR " + r.getIssues().get(0).getDescription()); System.exit(1); }
    long np = strip(r.getRulesetAst(), new HashSet<>(Arrays.asList("source_position"))).getSerializedSize();
    System.out.println(Math.round(np * 1.0181));
  }
}
