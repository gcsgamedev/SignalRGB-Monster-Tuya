import QtQuick 2.15
import QtQuick.Controls 2.15
Item {
 anchors.fill: parent
 Column {
  anchors.centerIn: parent
  spacing: 10
  Label { text: 'Monster Tuya - Phase 3.6'; font.pixelSize: 20 }
  Label { text: 'Diagnostic receiver: 127.0.0.1:8766' }
  Label { text: 'RGB OFF by default; enable separately in each device settings.' }
  Label { text: 'Right = forced red; Left = forced blue; max 1/sec each.' }
  Label { text: 'Registered controllers: ' + service.controllers.length }
  Repeater { model: service.controllers; delegate: Label { text: model.modelData.obj.name } }
 }
}
