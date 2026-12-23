import QtQuick 2.15
import QtQuick.Controls 2.15
Item {
 anchors.fill: parent
 Column {
  anchors.centerIn: parent
  spacing: 10
  Label { text: 'Monster Tuya - Phase 4.0'; font.pixelSize: 20 }
  Label { text: 'RGB OFF by default. Configure each light separately.' }
  Label { text: 'Canvas position trial: 5x5, center pixel; max 10/sec.' }
  Label { text: 'Diagnostic receiver: 127.0.0.1:8766' }
  Label { text: 'Registered controllers: ' + service.controllers.length }
  Repeater { model: service.controllers; delegate: Label { text: model.modelData.obj.name } }
 }
}
